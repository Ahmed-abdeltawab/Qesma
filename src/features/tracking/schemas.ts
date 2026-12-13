import { z } from "zod";
import { normalizeEgyptPhone } from "@/lib/formatters";

const ARABIC_INDIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const EASTERN_ARABIC_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function normalizeLookupDigits(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (char) => String(ARABIC_INDIC_DIGITS.indexOf(char)))
    .replace(/[۰-۹]/g, (char) => String(EASTERN_ARABIC_DIGITS.indexOf(char)));
}

export function normalizeOrderCodeInput(raw: string): string {
  const cleaned = normalizeLookupDigits(raw)
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");

  if (/^QSM[0-9A-HJKMNP-TV-Z]{6}$/.test(cleaned)) {
    return `QSM-${cleaned.slice(3)}`;
  }

  if (/^[0-9A-HJKMNP-TV-Z]{6}$/.test(cleaned)) {
    return `QSM-${cleaned}`;
  }

  return cleaned;
}

export const trackingTokenSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{16,64}$/, "رابط التتبع غير صالح.");

export const orderCodeSchema = z
  .string()
  .transform(normalizeOrderCodeInput)
  .pipe(
    z
      .string()
      .regex(/^QSM-[0-9A-HJKMNP-TV-Z]{6}$/, "أدخل رقم الطلب بصيغة QSM-XXXXXX.")
  );

export const trackingPhoneSchema = z
  .string()
  .trim()
  .min(1, "يرجى إدخال رقم الواتساب المستخدم في الطلب.")
  .max(32, "رقم الواتساب غير صالح.")
  .refine((val) => normalizeEgyptPhone(val) !== null, {
    error: "أدخل رقم الواتساب المصري المستخدم في الطلب (010 / 011 / 012 / 015).",
  });

export const lookupOrderSchema = z.object({
  orderCode: orderCodeSchema,
  customerPhone: trackingPhoneSchema,
});

export type LookupOrderInput = z.infer<typeof lookupOrderSchema>;

export const recordTrackingEventSchema = z.object({
  trackingToken: trackingTokenSchema,
  sessionId: z.string().trim().min(4).max(128),
  eventType: z.enum(["tracking_viewed", "whatsapp_clicked"]),
  context: z.string().trim().max(64).optional(),
});

export type RecordTrackingEventInput = z.infer<typeof recordTrackingEventSchema>;

export function validateOrderCodeClient(value: string): string | undefined {
  const parsed = orderCodeSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export function validateTrackingPhoneClient(value: string): string | undefined {
  const parsed = trackingPhoneSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}
