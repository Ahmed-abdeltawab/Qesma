import { z } from "zod";
import { PAYMENT_METHODS } from "@/db/schema";
import { normalizeEgyptPhone } from "@/lib/formatters";

export const LISTING_NOTES_MAX_LENGTH = 200;

export const payoutAccountSchema = z
  .string()
  .trim()
  .min(3, "أدخل حساب InstaPay أو رقم فودافون كاش للاستلام.")
  .max(120, "بيانات الاستلام طويلة جداً.");

export const ownerListingWhatsappSchema = z
  .string()
  .trim()
  .min(1, "أدخل رقم الواتساب المصري للتواصل.")
  .max(32, "رقم الواتساب غير صالح.")
  .refine((val) => normalizeEgyptPhone(val) !== null, {
    error: "أدخل رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015.",
  });

export const ownerListingNotesSchema = z
  .string()
  .trim()
  .max(LISTING_NOTES_MAX_LENGTH, `الحد الأقصى للملاحظات ${LISTING_NOTES_MAX_LENGTH} حرف.`);

export const createOwnerListingSchema = z.object({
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
  payoutMethod: z.enum(PAYMENT_METHODS, {
    error: "اختر وسيلة استلام الأرباح.",
  }),
  payoutAccount: payoutAccountSchema,
  whatsapp: ownerListingWhatsappSchema,
  notes: ownerListingNotesSchema.optional().or(z.literal("")),
});

export const updateOwnerListingSchema = z.object({
  listingId: z.string().uuid("معرّف العرض غير صالح."),
  totalSeats: z.coerce.number().int().min(1).max(10).optional(),
  status: z.enum(["active", "paused"]).optional(),
});

export type CreateOwnerListingInput = z.infer<typeof createOwnerListingSchema>;
export type UpdateOwnerListingInput = z.infer<typeof updateOwnerListingSchema>;

export function validatePayoutAccountClient(value: string): string | undefined {
  const parsed = payoutAccountSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export function validateListingWhatsappClient(value: string): string | undefined {
  const parsed = ownerListingWhatsappSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}
