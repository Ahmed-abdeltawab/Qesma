import { z } from "zod";
import { normalizeEgyptPhone } from "@/lib/formatters";
import { validateImageFileClient } from "@/lib/image-file-validation";

export const LISTING_NOTES_MAX_LENGTH = 200;

export const ownerListingWhatsappSchema = z
  .string()
  .trim()
  .min(1, "أدخل رقم الموبايل المصري للتواصل.")
  .max(32, "رقم الموبايل غير صالح.")
  .refine((val) => normalizeEgyptPhone(val) !== null, {
    error: "أدخل رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015.",
  });

export const ownerListingNotesSchema = z
  .string()
  .trim()
  .max(
    LISTING_NOTES_MAX_LENGTH,
    `الحد الأقصى للملاحظات ${LISTING_NOTES_MAX_LENGTH} حرف.`
  );

export const createOwnerListingFieldsSchema = z.object({
  planSlug: z
    .string()
    .trim()
    .min(1, "يرجى اختيار الباقة.")
    .max(80, "الباقة غير صالحة.")
    .regex(/^[a-z0-9-]+$/, "الباقة غير صالحة."),
  totalSeats: z.coerce
    .number()
    .int("عدد المقاعد يجب أن يكون رقماً صحيحاً.")
    .min(1, "اختر مقعداً واحداً على الأقل.")
    .max(10, "تجاوزت الحد الأقصى للمقاعد."),
  whatsapp: ownerListingWhatsappSchema,
  notes: ownerListingNotesSchema.optional().or(z.literal("")),
});

export const updateOwnerListingSchema = z.object({
  listingId: z.string().uuid("معرّف العرض غير صالح."),
  totalSeats: z.coerce.number().int().min(1).max(10).optional(),
  status: z.enum(["active", "paused"]).optional(),
});

export type CreateOwnerListingFieldsInput = z.infer<
  typeof createOwnerListingFieldsSchema
>;
export type UpdateOwnerListingInput = z.infer<typeof updateOwnerListingSchema>;

export function validateListingWhatsappClient(value: string): string | undefined {
  const parsed = ownerListingWhatsappSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export function validateOwnerProofFileClient(file: File | null): string | null {
  return validateImageFileClient(file, "صورة إثبات الاشتراك");
}
