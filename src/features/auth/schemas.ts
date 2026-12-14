import { z } from "zod";
import { normalizeEgyptPhone } from "@/lib/formatters";

export const authEmailSchema = z
  .string()
  .trim()
  .min(1, "يرجى إدخال البريد الإلكتروني.")
  .max(254, "البريد الإلكتروني طويل جداً.")
  .toLowerCase()
  .pipe(
    z.email("تأكد من كتابة بريد إلكتروني صحيح (مثال: name@gmail.com).")
  );

export const loginPasswordSchema = z
  .string()
  .min(1, "يرجى إدخال كلمة المرور.")
  .max(72, "كلمة المرور غير صالحة.");

const utf8Encoder = new TextEncoder();

export const newPasswordSchema = z
  .string()
  .min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل.")
  .max(72, "كلمة المرور يجب ألا تتجاوز 72 حرفاً.")
  .refine((val) => utf8Encoder.encode(val).length <= 72, {
    error: "كلمة المرور طويلة جداً (الحد الأقصى 72 بايت).",
  })
  .refine((val) => /[A-Za-z\u0600-\u06FF]/.test(val) && /\d/.test(val), {
    error: "يجب أن تحتوي كلمة المرور على حرف واحد ورقم واحد على الأقل.",
  });

export const fullNameSchema = z
  .string()
  .trim()
  .min(2, "يرجى إدخال الاسم الكامل (حرفين على الأقل).")
  .max(80, "الاسم طويل جداً.");

export const optionalWhatsappSchema = z
  .string()
  .trim()
  .max(32, "رقم الواتساب غير صالح.")
  .refine((val) => val === "" || normalizeEgyptPhone(val) !== null, {
    error:
      "أدخل رقم موبايل مصري صحيح (مثال: 01012345678) أو اترك الحقل فارغاً.",
  });

export const loginSchema = z.object({
  email: authEmailSchema,
  password: loginPasswordSchema,
});

export const registerSchema = z
  .object({
    fullName: fullNameSchema,
    email: authEmailSchema,
    phone: optionalWhatsappSchema.default(""),
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "يرجى تأكيد كلمة المرور."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "كلمتا المرور غير متطابقتين.",
  });

export const forgotPasswordSchema = z.object({
  email: authEmailSchema,
});

export const resetPasswordSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "يرجى تأكيد كلمة المرور الجديدة."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "كلمتا المرور غير متطابقتين.",
  });

export const resendVerificationSchema = z.object({
  email: authEmailSchema,
});

export function validateAuthEmail(value: string): string | undefined {
  const parsed = authEmailSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export function validateNewPassword(value: string): string | undefined {
  const parsed = newPasswordSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export function validateFullName(value: string): string | undefined {
  const parsed = fullNameSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export function validateOptionalWhatsapp(value: string): string | undefined {
  const parsed = optionalWhatsappSchema.safeParse(value);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

export function extractFieldErrors(
  issues: z.core.$ZodIssue[]
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }
  return fieldErrors;
}
