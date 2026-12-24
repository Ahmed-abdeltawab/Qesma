import { z } from "zod";
import { PAYMENT_METHODS, TIER_KEYS } from "@/db/schema";
import { normalizeEgyptPhone } from "@/lib/formatters";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_UPLOAD_IMAGE_SIZE_BYTES,
  type AllowedImageMimeType,
  formatFileSize,
  validateImageFileClient,
} from "@/lib/image-file-validation";

export const MAX_RECEIPT_FILE_SIZE_BYTES = MAX_UPLOAD_IMAGE_SIZE_BYTES;
export const ALLOWED_RECEIPT_MIME_TYPES = ALLOWED_IMAGE_MIME_TYPES;
export type AllowedReceiptMimeType = AllowedImageMimeType;
export { formatFileSize };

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
  .max(32, "رقم الواتساب غير صالح.")
  .refine((val) => val === "" || normalizeEgyptPhone(val) !== null, {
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
  customerPhone: customerPhoneSchema.optional(),
  paymentMethod: z.enum(PAYMENT_METHODS, {
    error: "يرجى اختيار وسيلة دفع صالحة.",
  }),
  expectedAmountEgp: z.coerce.number().int().positive().max(1_000_000).optional(),
  ownerListingId: z
    .string({ error: "يرجى اختيار مجموعة مالك متاحة لإتمام الطلب." })
    .uuid("يرجى اختيار مجموعة مالك متاحة لإتمام الطلب."),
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

export function validateReceiptFileClient(file: File | null): string | null {
  return validateImageFileClient(file, "لقطة شاشة إيصال التحويل");
}
