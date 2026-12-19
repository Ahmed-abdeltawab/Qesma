import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getDb } from "@/db";
import { funnelEvents, ownerWaitlist } from "@/db/schema";
import { maskPhone, normalizeEgyptPhone } from "@/lib/formatters";
import { ownerWaitlistSubmissionSchema } from "./schemas";
import type {
  OwnerWaitlistEntryDto,
  OwnerWaitlistErrorCode,
  OwnerWaitlistFieldErrors,
} from "./types";

const IP_RATE_WINDOW_MS = 15 * 60 * 1000;
const IP_RATE_MAX_SUBMISSIONS = 5;

const PHONE_RATE_WINDOW_MS = 60 * 60 * 1000;
const PHONE_RATE_MAX_SUBMISSIONS = 3;

const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;

const ipRateStore = new Map<string, number[]>();
const phoneRateStore = new Map<string, number[]>();

function checkSlidingWindowLimit(
  store: Map<string, number[]>,
  key: string,
  windowMs: number,
  maxCount: number
): boolean {
  const now = Date.now();
  const windowStart = now - windowMs;

  if (store.size > 1000) {
    for (const [entryKey, timestamps] of store.entries()) {
      const active = timestamps.filter((t) => t > windowStart);
      if (active.length === 0) {
        store.delete(entryKey);
      } else {
        store.set(entryKey, active);
      }
    }
  }

  const recent = (store.get(key) ?? []).filter((t) => t > windowStart);
  if (recent.length >= maxCount) {
    store.set(key, recent);
    return false;
  }

  recent.push(now);
  store.set(key, recent);
  return true;
}

export function checkOwnerWaitlistIpRateLimit(clientKey: string): boolean {
  return checkSlidingWindowLimit(
    ipRateStore,
    clientKey,
    IP_RATE_WINDOW_MS,
    IP_RATE_MAX_SUBMISSIONS
  );
}

export function checkOwnerWaitlistPhoneRateLimit(whatsappE164: string): boolean {
  return checkSlidingWindowLimit(
    phoneRateStore,
    whatsappE164,
    PHONE_RATE_WINDOW_MS,
    PHONE_RATE_MAX_SUBMISSIONS
  );
}

export class OwnerWaitlistServiceError extends Error {
  readonly status: number;
  readonly code: OwnerWaitlistErrorCode;
  readonly fieldErrors?: OwnerWaitlistFieldErrors;

  constructor(
    status: number,
    code: OwnerWaitlistErrorCode,
    message: string,
    fieldErrors?: OwnerWaitlistFieldErrors
  ) {
    super(message);
    this.name = "OwnerWaitlistServiceError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function getOwnerWaitlistSuccessMessage(
  alreadyRegistered: boolean
): string {
  return alreadyRegistered
    ? "هذه الباقة مسجّلة لدينا بالفعل برقم الواتساب نفسه خلال آخر 24 ساعة."
    : "تم تسجيل مقاعدك في قائمة المُلاك بنجاح. سنتواصل معك عبر واتساب فور فتح دفعة المُلاك.";
}

export async function createOwnerWaitlistEntry(
  rawInput: unknown,
  context: { clientKey: string }
): Promise<{ alreadyRegistered: boolean; entry: OwnerWaitlistEntryDto }> {
  if (!checkOwnerWaitlistIpRateLimit(context.clientKey)) {
    throw new OwnerWaitlistServiceError(
      429,
      "RATE_LIMITED",
      "تم إرسال عدة طلبات في وقت قصير. يرجى الانتظار دقائق ثم المحاولة مجدداً."
    );
  }

  const parsed = ownerWaitlistSubmissionSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: OwnerWaitlistFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "serviceName" && !fieldErrors.serviceName) {
        fieldErrors.serviceName = issue.message;
      } else if (field === "availableSeats" && !fieldErrors.availableSeats) {
        fieldErrors.availableSeats = issue.message;
      } else if (field === "whatsapp" && !fieldErrors.whatsapp) {
        fieldErrors.whatsapp = issue.message;
      } else if (field === "notes" && !fieldErrors.notes) {
        fieldErrors.notes = issue.message;
      }
    }

    throw new OwnerWaitlistServiceError(
      400,
      "VALIDATION_ERROR",
      "يرجى مراجعة البيانات المدخلة والتأكد من صحتها.",
      Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined
    );
  }

  const whatsappE164 = normalizeEgyptPhone(parsed.data.whatsapp);
  if (!whatsappE164) {
    throw new OwnerWaitlistServiceError(
      400,
      "VALIDATION_ERROR",
      "يرجى مراجعة البيانات المدخلة والتأكد من صحتها.",
      {
        whatsapp:
          "أدخل رقم واتساب مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015 (أو +20).",
      }
    );
  }

  const maskedWhatsapp = maskPhone(whatsappE164);

  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return {
      alreadyRegistered: false,
      entry: {
        serviceName: parsed.data.serviceName,
        availableSeats: parsed.data.availableSeats,
        maskedWhatsapp,
        notes: parsed.data.notes,
      },
    };
  }

  if (!checkOwnerWaitlistPhoneRateLimit(whatsappE164)) {
    throw new OwnerWaitlistServiceError(
      429,
      "RATE_LIMITED",
      "تم تسجيل عدة طلبات بهذا الرقم خلال الساعة الأخيرة. يرجى المحاولة لاحقاً."
    );
  }

  const sessionId = parsed.data.sessionId ?? `anon-${nanoid(12)}`;
  const db = getDb();

  return db.transaction(async (tx) => {
    const lockKey = `${whatsappE164}:${parsed.data.serviceName.toLowerCase()}`;
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`);

    const duplicateCutoff = new Date(Date.now() - DUPLICATE_WINDOW_MS);

    const [existing] = await tx
      .select({ id: ownerWaitlist.id })
      .from(ownerWaitlist)
      .where(
        and(
          eq(ownerWaitlist.whatsappE164, whatsappE164),
          sql`lower(${ownerWaitlist.serviceName}) = lower(${parsed.data.serviceName})`,
          gte(ownerWaitlist.createdAt, duplicateCutoff)
        )
      )
      .limit(1);

    if (existing) {
      return {
        alreadyRegistered: true,
        entry: {
          serviceName: parsed.data.serviceName,
          availableSeats: parsed.data.availableSeats,
          maskedWhatsapp,
          notes: null,
        },
      };
    }

    const [inserted] = await tx
      .insert(ownerWaitlist)
      .values({
        serviceName: parsed.data.serviceName,
        availableSeats: parsed.data.availableSeats,
        whatsappE164,
        notes: parsed.data.notes,
      })
      .returning({
        serviceName: ownerWaitlist.serviceName,
        availableSeats: ownerWaitlist.availableSeats,
        notes: ownerWaitlist.notes,
      });

    if (!inserted) {
      throw new Error("Failed to insert owner_waitlist row");
    }

    await tx.insert(funnelEvents).values({
      eventType: "owner_waitlist_submitted",
      planSlug: null,
      tierKey: null,
      orderId: null,
      sessionId,
      metadata: {
        serviceName: parsed.data.serviceName,
        availableSeats: parsed.data.availableSeats,
      },
    });

    return {
      alreadyRegistered: false,
      entry: {
        serviceName: inserted.serviceName,
        availableSeats: inserted.availableSeats,
        maskedWhatsapp,
        notes: inserted.notes ?? null,
      },
    };
  });
}
