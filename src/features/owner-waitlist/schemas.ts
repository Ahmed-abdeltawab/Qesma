import { z } from "zod";
import { normalizeEgyptPhone } from "@/lib/formatters";

export const OWNER_SEATS_MIN = 1;
export const OWNER_SEATS_MAX = 5;
export const OWNER_SERVICE_NAME_MAX_LENGTH = 80;
export const OWNER_NOTES_MAX_LENGTH = 300;

export function normalizeServiceName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export const ownerServiceNameSchema = z
  .string({ error: "يرجى إدخال اسم الباقة العائلية." })
  .transform(normalizeServiceName)
  .pipe(
    z
      .string()
      .min(1, { error: "يرجى إدخال اسم الباقة العائلية." })
      .min(2, { error: "اسم الباقة يجب أن يكون حرفين على الأقل." })
      .max(OWNER_SERVICE_NAME_MAX_LENGTH, {
        error: `الحد الأقصى لاسم الباقة هو ${OWNER_SERVICE_NAME_MAX_LENGTH} حرفاً.`,
      })
  );

export const ownerAvailableSeatsSchema = z.preprocess(
  (value) =>
    typeof value === "boolean" || value === "" || value === null
      ? NaN
      : value,
  z.coerce
    .number({ error: "يرجى اختيار عدد المقاعد المتاحة." })
    .int({ error: "عدد المقاعد يجب أن يكون رقماً صحيحاً." })
    .min(OWNER_SEATS_MIN, {
      error: "الحد الأدنى للمقاعد المتاحة هو مقعد واحد.",
    })
    .max(OWNER_SEATS_MAX, {
      error: `الحد الأقصى للمقاعد المتاحة هو ${OWNER_SEATS_MAX} مقاعد.`,
    })
);

export const ownerWhatsappSchema = z
  .string({ error: "يرجى إدخال رقم الواتساب المصري." })
  .trim()
  .min(1, { error: "يرجى إدخال رقم الواتساب المصري للتواصل معك." })
  .max(32, { error: "رقم الواتساب طويل جداً." })
  .refine((val) => normalizeEgyptPhone(val) !== null, {
    error:
      "أدخل رقم واتساب مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015 (أو +20).",
  });

export const ownerNotesSchema = z
  .union([z.string({ error: "الملاحظات غير صالحة." }), z.null(), z.undefined()])
  .optional()
  .transform((val) => {
    if (typeof val !== "string") return null;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  })
  .refine((val) => val === null || val.length <= OWNER_NOTES_MAX_LENGTH, {
    error: `الحد الأقصى للملاحظات هو ${OWNER_NOTES_MAX_LENGTH} حرف.`,
  });

export const ownerWaitlistSubmissionSchema = z.object({
  serviceName: ownerServiceNameSchema,
  availableSeats: ownerAvailableSeatsSchema,
  whatsapp: ownerWhatsappSchema,
  notes: ownerNotesSchema,
  sessionId: z
    .string({ error: "معرّف الجلسة غير صالح." })
    .trim()
    .min(4, { error: "معرّف الجلسة غير صالح." })
    .max(128, { error: "معرّف الجلسة غير صالح." })
    .optional(),
  website: z.string().max(200).optional(),
});

export type OwnerWaitlistSubmissionInput = z.infer<
  typeof ownerWaitlistSubmissionSchema
>;

export function validateOwnerServiceNameClient(
  value: string
): string | undefined {
  const parsed = ownerServiceNameSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export function validateOwnerPhoneClient(value: string): string | undefined {
  const parsed = ownerWhatsappSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export function validateOwnerNotesClient(value: string): string | undefined {
  const parsed = ownerNotesSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export function formatArabicSeatsCount(seats: number): string {
  if (seats === 1) return "مقعد واحد";
  if (seats === 2) return "مقعدان";
  if (seats >= 3 && seats <= 10) return `${seats} مقاعد`;
  return `${seats} مقعد`;
}
