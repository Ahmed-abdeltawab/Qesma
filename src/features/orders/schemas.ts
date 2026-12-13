import { z } from "zod";
import { PAYMENT_METHODS, TIER_KEYS } from "@/db/schema";
import { normalizeEgyptPhone } from "@/lib/formatters";

export const MAX_RECEIPT_FILE_SIZE_BYTES = 4 * 1024 * 1024;

export const ALLOWED_RECEIPT_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export type AllowedReceiptMimeType = (typeof ALLOWED_RECEIPT_MIME_TYPES)[number];

export const createOrderFieldsSchema = z.object({
  planSlug: z
    .string()
    .trim()
    .min(1, "يرجى اختيار الباقة.")
    .max(80, "الباقة المختارة غير صالحة.")
    .regex(/^[a-z0-9-]+$/, "الباقة المختارة غير صالحة."),
  tierKey: z.enum(TIER_KEYS, { error: "المدة المختارة غير صالحة." }),
  customerEmail: z
    .string()
    .trim()
    .min(1, "يرجى إدخال بريدك الإلكتروني الشخصي لاستلام الدعوة.")
    .max(254, "البريد الإلكتروني طويل جداً.")
    .toLowerCase()
    .pipe(
      z.email("تأكد من كتابة بريد إلكتروني صحيح (مثال: name@gmail.com).")
    ),
  customerPhone: z
    .string()
    .trim()
    .min(1, "يرجى إدخال رقم الواتساب المصري للتواصل وتأكيد التفعيل.")
    .max(32, "رقم الواتساب غير صالح.")
    .refine((val) => normalizeEgyptPhone(val) !== null, {
      error:
        "أدخل رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015 (أو +20).",
    }),
  paymentMethod: z.enum(PAYMENT_METHODS, {
    error: "يرجى اختيار وسيلة دفع صالحة.",
  }),
  sessionId: z.string().trim().min(4).max(128).optional(),
  renewalOfOrderId: z.string().uuid().optional(),
});

export type CreateOrderFieldsInput = z.infer<typeof createOrderFieldsSchema>;

export const recordCheckoutStartedSchema = z.object({
  planSlug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  tierKey: z.enum(TIER_KEYS),
  sessionId: z.string().trim().min(4).max(128),
});

export function validateReceiptFileClient(file: File | null): string | null {
  if (!file) {
    return "يرجى رفع لقطة شاشة إيصال التحويل.";
  }

  if (
    !ALLOWED_RECEIPT_MIME_TYPES.includes(
      file.type as AllowedReceiptMimeType
    )
  ) {
    return "يرجى اختيار ملف صورة صالح (PNG أو JPG أو WEBP).";
  }

  if (file.size <= 0) {
    return "ملف الصورة فارغ. يرجى اختيار صورة صالحة.";
  }

  if (file.size > MAX_RECEIPT_FILE_SIZE_BYTES) {
    return "حجم الصورة يتجاوز الحد الأقصى المسموح (4 ميجابايت).";
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
