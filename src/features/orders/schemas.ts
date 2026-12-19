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

const ALLOWED_RECEIPT_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
]);

export const customerEmailSchema = z
  .string()
  .trim()
  .min(1, "يرجى إدخال بريدك الإلكتروني الشخصي لاستلام الدعوة.")
  .max(254, "البريد الإلكتروني طويل جداً.")
  .toLowerCase()
  .pipe(
    z.email("تأكد من كتابة بريد إلكتروني صحيح (مثال: name@gmail.com).")
  );

export const customerPhoneSchema = z
  .string()
  .trim()
  .min(1, "يرجى إدخال رقم الواتساب المصري للتواصل وتأكيد التفعيل.")
  .max(32, "رقم الواتساب غير صالح.")
  .refine((val) => normalizeEgyptPhone(val) !== null, {
    error:
      "أدخل رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015 (أو +20).",
  });

export const createOrderFieldsSchema = z.object({
  planSlug: z
    .string()
    .trim()
    .min(1, "يرجى اختيار الباقة.")
    .max(80, "الباقة المختارة غير صالحة.")
    .regex(/^[a-z0-9-]+$/, "الباقة المختارة غير صالحة."),
  tierKey: z.enum(TIER_KEYS, { error: "المدة المختارة غير صالحة." }),
  customerEmail: customerEmailSchema,
  customerPhone: customerPhoneSchema,
  paymentMethod: z.enum(PAYMENT_METHODS, {
    error: "يرجى اختيار وسيلة دفع صالحة.",
  }),
  expectedAmountEgp: z.coerce.number().int().positive().max(1_000_000).optional(),
  ownerListingId: z.string().uuid("معرّف المجموعة غير صالح.").optional(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  sessionId: z.string().trim().min(4).max(128).optional(),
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

export function validateCustomerEmailClient(value: string): string | undefined {
  const parsed = customerEmailSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export function validateCustomerPhoneClient(value: string): string | undefined {
  const parsed = customerPhoneSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

function getFileExtension(fileName: string): string {
  const trimmed = fileName.trim().toLowerCase();
  const lastDot = trimmed.lastIndexOf(".");
  return lastDot >= 0 ? trimmed.slice(lastDot) : "";
}

export function validateReceiptFileClient(file: File | null): string | null {
  if (!file) {
    return "يرجى رفع لقطة شاشة إيصال التحويل.";
  }

  const ext = getFileExtension(file.name);
  const rawType = file.type.trim().toLowerCase();
  const normalizedType = rawType === "image/jpg" ? "image/jpeg" : rawType;

  if (
    normalizedType === "image/heic" ||
    normalizedType === "image/heif" ||
    ext === ".heic" ||
    ext === ".heif"
  ) {
    return "صور HEIC غير مدعومة حالياً. يرجى أخذ لقطة شاشة (Screenshot) أو تحويلها إلى JPG أو PNG.";
  }

  if (normalizedType !== "") {
    if (
      !ALLOWED_RECEIPT_MIME_TYPES.includes(
        normalizedType as AllowedReceiptMimeType
      )
    ) {
      return "يرجى اختيار ملف صورة صالح (PNG أو JPG أو WEBP).";
    }
  } else if (!ALLOWED_RECEIPT_EXTENSIONS.has(ext)) {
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
