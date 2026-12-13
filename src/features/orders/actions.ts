"use server";

import { and, eq, gte } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { funnelEvents, type TierKey } from "@/db/schema";
import { extractClientRateLimitKey } from "@/lib/request-ip";
import { getActivePlanAndTierForOrder } from "./queries";
import { recordCheckoutStartedSchema } from "./schemas";

const ACTION_RATE_WINDOW_MS = 10 * 60 * 1000;
const ACTION_RATE_MAX_CALLS = 15;
const SESSION_DEDUP_WINDOW_MS = 30 * 60 * 1000;

const actionRateStore = new Map<string, number[]>();
const recentSessionDedup = new Map<string, number>();

function checkActionRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const windowStart = now - ACTION_RATE_WINDOW_MS;

  if (actionRateStore.size > 1000) {
    for (const [key, timestamps] of actionRateStore.entries()) {
      const active = timestamps.filter((t) => t > windowStart);
      if (active.length === 0) {
        actionRateStore.delete(key);
      } else {
        actionRateStore.set(key, active);
      }
    }
  }

  const recent = (actionRateStore.get(clientKey) ?? []).filter(
    (t) => t > windowStart
  );
  if (recent.length >= ACTION_RATE_MAX_CALLS) {
    actionRateStore.set(clientKey, recent);
    return false;
  }

  recent.push(now);
  actionRateStore.set(clientKey, recent);
  return true;
}

export async function recordCheckoutStartedAction(input: {
  planSlug: string;
  tierKey: TierKey;
  sessionId: string;
}): Promise<{ ok: boolean }> {
  const parsed = recordCheckoutStartedSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false };
  }

  const now = Date.now();
  if (recentSessionDedup.size > 1000) {
    for (const [key, expiresAt] of recentSessionDedup.entries()) {
      if (expiresAt <= now) {
        recentSessionDedup.delete(key);
      }
    }
  }

  const existingDedup = recentSessionDedup.get(parsed.data.sessionId);
  if (existingDedup && existingDedup > now) {
    return { ok: true };
  }

  try {
    const requestHeaders = await headers();
    const clientKey = extractClientRateLimitKey(requestHeaders);
    if (!checkActionRateLimit(clientKey)) {
      return { ok: false };
    }

    const activeSelection = await getActivePlanAndTierForOrder(
      parsed.data.planSlug,
      parsed.data.tierKey
    );
    if (!activeSelection) {
      return { ok: false };
    }

    const db = getDb();
    const windowStart = new Date(now - SESSION_DEDUP_WINDOW_MS);

    const existingEvent = await db.query.funnelEvents.findFirst({
      where: and(
        eq(funnelEvents.eventType, "checkout_started"),
        eq(funnelEvents.sessionId, parsed.data.sessionId),
        gte(funnelEvents.createdAt, windowStart)
      ),
      columns: { id: true },
    });

    if (existingEvent) {
      recentSessionDedup.set(
        parsed.data.sessionId,
        now + SESSION_DEDUP_WINDOW_MS
      );
      return { ok: true };
    }

    await db.insert(funnelEvents).values({
      eventType: "checkout_started",
      planSlug: activeSelection.plan.slug,
      tierKey: activeSelection.tier.tierKey,
      sessionId: parsed.data.sessionId,
    });

    recentSessionDedup.set(
      parsed.data.sessionId,
      now + SESSION_DEDUP_WINDOW_MS
    );
    return { ok: true };
  } catch (err) {
    console.error("Failed to record checkout_started event:", err);
    return { ok: false };
  }
}
