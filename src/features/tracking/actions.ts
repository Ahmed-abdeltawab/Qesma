"use server";

import { and, eq, gte } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { funnelEvents, orders } from "@/db/schema";
import { normalizeEgyptPhone } from "@/lib/formatters";
import { extractClientRateLimitKey } from "@/lib/request-ip";
import { verifyOrderLookup } from "./queries";
import {
  lookupOrderSchema,
  recordTrackingEventSchema,
  type RecordTrackingEventInput,
} from "./schemas";
import type { LookupOrderActionState } from "./types";

const LOOKUP_RATE_WINDOW_MS = 15 * 60 * 1000;
const LOOKUP_RATE_MAX_ATTEMPTS = 15;

const EVENT_RATE_WINDOW_MS = 10 * 60 * 1000;
const EVENT_RATE_MAX_CALLS = 30;
const VIEWED_DEDUP_WINDOW_MS = 30 * 60 * 1000;

const lookupRateStore = new Map<string, number[]>();
const eventRateStore = new Map<string, number[]>();
const recentViewedDedup = new Map<string, number>();

function checkSlidingWindowLimit(
  store: Map<string, number[]>,
  clientKey: string,
  windowMs: number,
  maxCount: number
): boolean {
  const now = Date.now();
  const windowStart = now - windowMs;

  if (store.size > 1000) {
    for (const [key, timestamps] of store.entries()) {
      const active = timestamps.filter((t) => t > windowStart);
      if (active.length === 0) {
        store.delete(key);
      } else {
        store.set(key, active);
      }
    }
  }

  const recent = (store.get(clientKey) ?? []).filter((t) => t > windowStart);
  if (recent.length >= maxCount) {
    store.set(clientKey, recent);
    return false;
  }

  recent.push(now);
  store.set(clientKey, recent);
  return true;
}

export async function lookupOrderAction(input: {
  orderCode: string;
  customerPhone: string;
}): Promise<LookupOrderActionState> {
  try {
    const requestHeaders = await headers();
    const clientKey = extractClientRateLimitKey(requestHeaders);

    if (
      !checkSlidingWindowLimit(
        lookupRateStore,
        clientKey,
        LOOKUP_RATE_WINDOW_MS,
        LOOKUP_RATE_MAX_ATTEMPTS
      )
    ) {
      return {
        ok: false,
        code: "RATE_LIMITED",
        error:
          "تم إجراء محاولات بحث كثيرة في وقت قصير. يرجى الانتظار دقائق ثم المحاولة مجدداً.",
      };
    }

    const parsed = lookupOrderSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors: { orderCode?: string; customerPhone?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "orderCode" && !fieldErrors.orderCode) {
          fieldErrors.orderCode = issue.message;
        } else if (key === "customerPhone" && !fieldErrors.customerPhone) {
          fieldErrors.customerPhone = issue.message;
        }
      }

      return {
        ok: false,
        code: "VALIDATION_ERROR",
        error: "يرجى التأكد من صيغة رقم الطلب ورقم الواتساب.",
        fieldErrors,
      };
    }

    const normalizedPhone = normalizeEgyptPhone(parsed.data.customerPhone);
    if (!normalizedPhone) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        error: "يرجى التأكد من صيغة رقم الواتساب المصري.",
        fieldErrors: {
          customerPhone:
            "أدخل رقم الواتساب المصري المستخدم في الطلب (010 / 011 / 012 / 015).",
        },
      };
    }

    const verified = await verifyOrderLookup(
      parsed.data.orderCode,
      normalizedPhone
    );

    if (!verified) {
      return {
        ok: false,
        code: "NOT_FOUND",
        error:
          "لم نجد طلباً مطابقاً لرقم الطلب ورقم الواتساب المدخلين. تأكد من البيانات أو تواصل معنا عبر واتساب.",
      };
    }

    return {
      ok: true,
      primaryOrder: verified.primaryOrder,
      relatedOrders: verified.relatedOrders,
    };
  } catch (err) {
    console.error("lookupOrderAction failed:", err);
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      error: "حدث خطأ أثناء البحث عن الطلب. يرجى المحاولة مرة أخرى.",
    };
  }
}

export async function recordTrackingFunnelEventAction(
  input: RecordTrackingEventInput
): Promise<{ ok: boolean }> {
  const parsed = recordTrackingEventSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false };
  }

  const now = Date.now();
  if (recentViewedDedup.size > 1000) {
    for (const [key, expiresAt] of recentViewedDedup.entries()) {
      if (expiresAt <= now) {
        recentViewedDedup.delete(key);
      }
    }
  }

  const dedupKey = `${parsed.data.sessionId}:${parsed.data.trackingToken}`;
  if (parsed.data.eventType === "tracking_viewed") {
    const cachedExpiry = recentViewedDedup.get(dedupKey);
    if (cachedExpiry && cachedExpiry > now) {
      return { ok: true };
    }
  }

  try {
    const requestHeaders = await headers();
    const clientKey = extractClientRateLimitKey(requestHeaders);

    if (
      !checkSlidingWindowLimit(
        eventRateStore,
        clientKey,
        EVENT_RATE_WINDOW_MS,
        EVENT_RATE_MAX_CALLS
      )
    ) {
      return { ok: false };
    }

    const db = getDb();
    const orderRow = await db.query.orders.findFirst({
      where: eq(orders.trackingToken, parsed.data.trackingToken),
      columns: {
        id: true,
        status: true,
      },
      with: {
        plan: {
          columns: {
            slug: true,
          },
        },
        planTier: {
          columns: {
            tierKey: true,
          },
        },
      },
    });

    if (!orderRow) {
      return { ok: false };
    }

    if (parsed.data.eventType === "tracking_viewed") {
      const windowStart = new Date(now - VIEWED_DEDUP_WINDOW_MS);
      const existing = await db.query.funnelEvents.findFirst({
        where: and(
          eq(funnelEvents.eventType, "tracking_viewed"),
          eq(funnelEvents.orderId, orderRow.id),
          eq(funnelEvents.sessionId, parsed.data.sessionId),
          gte(funnelEvents.createdAt, windowStart)
        ),
        columns: { id: true },
      });

      if (existing) {
        recentViewedDedup.set(dedupKey, now + VIEWED_DEDUP_WINDOW_MS);
        return { ok: true };
      }
    }

    await db.insert(funnelEvents).values({
      eventType: parsed.data.eventType,
      planSlug: orderRow.plan?.slug ?? null,
      tierKey: orderRow.planTier?.tierKey ?? null,
      orderId: orderRow.id,
      sessionId: parsed.data.sessionId,
      metadata: {
        orderStatus: orderRow.status,
        ...(parsed.data.context ? { context: parsed.data.context } : {}),
      },
    });

    if (parsed.data.eventType === "tracking_viewed") {
      recentViewedDedup.set(dedupKey, now + VIEWED_DEDUP_WINDOW_MS);
    }

    return { ok: true };
  } catch (err) {
    console.error("recordTrackingFunnelEventAction failed:", err);
    return { ok: false };
  }
}
