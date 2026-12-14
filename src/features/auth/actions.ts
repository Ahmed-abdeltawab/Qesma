"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSiteUrl } from "@/lib/env";
import { normalizeEgyptPhone } from "@/lib/formatters";
import { extractClientRateLimitKey } from "@/lib/request-ip";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  consumeEmailActionRateLimit,
  consumeRegisterRateLimit,
  consumeResetPasswordRateLimit,
  recordLoginFailure,
} from "./rate-limit";
import { DEFAULT_AUTH_REDIRECT, sanitizeAuthNextPath } from "./redirect";
import {
  extractFieldErrors,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
} from "./schemas";
import { ensureUserProfile } from "./session";
import { createSupabaseServerClient } from "./supabase-server";
import type {
  AuthActionState,
  ForgotPasswordActionState,
  RegisterActionState,
  ResendVerificationState,
} from "./types";

function getSiteOrigin(): string {
  return getSiteUrl().replace(/\/+$/, "");
}

function getStringField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: getStringField(formData, "email"),
    password: getStringField(formData, "password"),
  });

  if (!parsed.success) {
    const fieldErrors = extractFieldErrors(parsed.error.issues);
    return {
      error: parsed.error.issues[0]?.message || "يرجى مراجعة البيانات المدخلة.",
      fieldErrors,
    };
  }

  const requestHeaders = await headers();
  const ip = extractClientRateLimitKey(requestHeaders);

  if (!checkLoginRateLimit(ip, parsed.data.email)) {
    return {
      error:
        "تم تجاوز الحد المسموح لمحاولات تسجيل الدخول. يرجى الانتظار 15 دقيقة ثم المحاولة مجدداً.",
    };
  }

  let shouldRedirectTo: string | null = null;

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      recordLoginFailure(ip, parsed.data.email);

      if (error?.code === "email_not_confirmed") {
        return {
          error:
            "يرجى تأكيد بريدك الإلكتروني أولاً عبر الرابط المرسل إليك قبل تسجيل الدخول.",
        };
      }

      return {
        error: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      };
    }

    clearLoginFailures(ip, parsed.data.email);

    try {
      await ensureUserProfile(data.user);
    } catch (profileErr) {
      console.error("Failed to sync user profile on login:", profileErr);
    }

    shouldRedirectTo = sanitizeAuthNextPath(
      getStringField(formData, "next"),
      DEFAULT_AUTH_REDIRECT
    );
  } catch (err) {
    console.error("loginAction failed:", err);
    return {
      error: "تعذر إتمام تسجيل الدخول حالياً. يرجى المحاولة بعد قليل.",
    };
  }

  redirect(shouldRedirectTo);
}

export async function registerAction(
  _prevState: RegisterActionState,
  formData: FormData
): Promise<RegisterActionState> {
  const parsed = registerSchema.safeParse({
    fullName: getStringField(formData, "fullName"),
    email: getStringField(formData, "email"),
    phone: getStringField(formData, "phone"),
    password: getStringField(formData, "password"),
    confirmPassword: getStringField(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    const fieldErrors = extractFieldErrors(parsed.error.issues);
    return {
      error: parsed.error.issues[0]?.message || "يرجى مراجعة البيانات المدخلة.",
      fieldErrors,
    };
  }

  const requestHeaders = await headers();
  const ip = extractClientRateLimitKey(requestHeaders);

  if (!consumeRegisterRateLimit(ip)) {
    return {
      error:
        "تم إرسال عدة طلبات تسجيل في وقت قصير. يرجى الانتظار 15 دقيقة ثم المحاولة مجدداً.",
    };
  }

  const safeNext = sanitizeAuthNextPath(
    getStringField(formData, "next"),
    DEFAULT_AUTH_REDIRECT
  );
  const normalizedPhone = parsed.data.phone
    ? normalizeEgyptPhone(parsed.data.phone)
    : null;
  const emailRedirectTo = `${getSiteOrigin()}/auth/callback?next=${encodeURIComponent(safeNext)}`;

  let shouldRedirectTo: string | null = null;

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo,
        data: {
          full_name: parsed.data.fullName,
          ...(normalizedPhone ? { whatsapp_e164: normalizedPhone } : {}),
        },
      },
    });

    if (error) {
      if (error.code === "weak_password") {
        return {
          error:
            "كلمة المرور ضعيفة جداً. اختر كلمة مرور من 8 أحرف على الأقل وتتضمن حروفاً وأرقاماً.",
          fieldErrors: {
            password:
              "اختر كلمة مرور أقوى (8 أحرف على الأقل وتتضمن حروفاً وأرقاماً).",
          },
        };
      }

      if (error.code === "email_address_invalid") {
        return {
          error: "البريد الإلكتروني غير صالح. يرجى التأكد من كتابته بشكل صحيح.",
          fieldErrors: {
            email: "يرجى إدخال بريد إلكتروني صالح.",
          },
        };
      }

      if (error.code === "over_email_send_rate_limit") {
        return {
          error:
            "تم إرسال عدة رسائل تفعيل مؤخراً. يرجى الانتظار دقائق قبل المحاولة مجدداً.",
        };
      }

      if (error.code === "user_already_exists") {
        // Non-enumerating confirmation state: matches Supabase anti-enumeration
        return {
          error: null,
          requiresEmailVerification: true,
          submittedEmail: parsed.data.email,
        };
      }

      console.error("Supabase signUp error:", error.code ?? error.message);
      return {
        error: "تعذر إنشاء الحساب حالياً. يرجى المحاولة مرة أخرى.",
      };
    }

    if (data.session && data.user) {
      try {
        await ensureUserProfile(data.user);
      } catch (profileErr) {
        console.error("Failed to sync user profile on register:", profileErr);
      }
      shouldRedirectTo = safeNext;
    } else {
      return {
        error: null,
        requiresEmailVerification: true,
        submittedEmail: parsed.data.email,
      };
    }
  } catch (err) {
    console.error("registerAction failed:", err);
    return {
      error: "تعذر إنشاء الحساب حالياً. يرجى المحاولة مرة أخرى.",
    };
  }

  redirect(shouldRedirectTo);
}

export async function resendVerificationEmailAction(
  _prevState: ResendVerificationState,
  formData: FormData
): Promise<ResendVerificationState> {
  const parsed = resendVerificationSchema.safeParse({
    email: getStringField(formData, "email"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message || "يرجى إدخال بريد إلكتروني صحيح.",
    };
  }

  const requestHeaders = await headers();
  const ip = extractClientRateLimitKey(requestHeaders);

  if (!consumeEmailActionRateLimit("resend", ip, parsed.data.email)) {
    return {
      ok: false,
      message:
        "تم طلب إعادة الإرسال أكثر من مرة. يرجى الانتظار 15 دقيقة ثم المحاولة مجدداً.",
    };
  }

  const safeNext = sanitizeAuthNextPath(
    getStringField(formData, "next"),
    DEFAULT_AUTH_REDIRECT
  );

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: parsed.data.email,
      options: {
        emailRedirectTo: `${getSiteOrigin()}/auth/callback?next=${encodeURIComponent(safeNext)}`,
      },
    });

    if (error) {
      console.error("Supabase resend error:", error.code ?? error.message);
    }
  } catch (err) {
    console.error("resendVerificationEmailAction failed:", err);
  }

  return {
    ok: true,
    message:
      "إذا كان الحساب بانتظار التفعيل، أرسلنا رابط تأكيد جديداً إلى بريدك الإلكتروني.",
  };
}

export async function forgotPasswordAction(
  _prevState: ForgotPasswordActionState,
  formData: FormData
): Promise<ForgotPasswordActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: getStringField(formData, "email"),
  });

  if (!parsed.success) {
    const fieldErrors = extractFieldErrors(parsed.error.issues);
    return {
      error: parsed.error.issues[0]?.message || "يرجى إدخال بريد إلكتروني صحيح.",
      fieldErrors,
    };
  }

  const requestHeaders = await headers();
  const ip = extractClientRateLimitKey(requestHeaders);

  if (!consumeEmailActionRateLimit("forgot", ip, parsed.data.email)) {
    return {
      error:
        "تم إرسال عدة طلبات في وقت قصير. يرجى الانتظار 15 دقيقة ثم المحاولة مجدداً.",
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(
      parsed.data.email,
      {
        redirectTo: `${getSiteOrigin()}/auth/callback?next=/reset-password`,
      }
    );

    if (error) {
      console.error(
        "Supabase resetPasswordForEmail error:",
        error.code ?? error.message
      );
    }
  } catch (err) {
    console.error("forgotPasswordAction failed:", err);
  }

  return {
    error: null,
    submitted: true,
    submittedEmail: parsed.data.email,
    submittedAt: Date.now(),
  };
}

export async function resetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: getStringField(formData, "password"),
    confirmPassword: getStringField(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    const fieldErrors = extractFieldErrors(parsed.error.issues);
    return {
      error: parsed.error.issues[0]?.message || "يرجى مراجعة كلمة المرور.",
      fieldErrors,
    };
  }

  const requestHeaders = await headers();
  const ip = extractClientRateLimitKey(requestHeaders);

  if (!consumeResetPasswordRateLimit(ip)) {
    return {
      error:
        "تم تجاوز الحد المسموح للمحاولات. يرجى الانتظار 15 دقيقة ثم المحاولة مجدداً.",
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        error:
          "انتهت صلاحية جلسة استعادة كلمة المرور. يرجى طلب رابط جديد من صفحة نسيت كلمة المرور.",
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (error) {
      if (error.code === "same_password") {
        return {
          error:
            "يجب اختيار كلمة مرور جديدة مختلفة عن كلمة المرور الحالية.",
          fieldErrors: {
            password: "اختر كلمة مرور جديدة مختلفة عن الحالية.",
          },
        };
      }

      if (error.code === "weak_password") {
        return {
          error:
            "كلمة المرور ضعيفة جداً. اختر كلمة مرور من 8 أحرف على الأقل وتتضمن حروفاً وأرقاماً.",
          fieldErrors: {
            password:
              "اختر كلمة مرور أقوى (8 أحرف على الأقل وتتضمن حروفاً وأرقاماً).",
          },
        };
      }

      console.error("Supabase updateUser error:", error.code ?? error.message);
      return {
        error:
          "تعذر تحديث كلمة المرور. تأكد من صلاحية رابط الاستعادة أو اطلب رابطاً جديداً.",
      };
    }

    const { error: signOutError } = await supabase.auth.signOut({
      scope: "global",
    });
    if (signOutError) {
      await supabase.auth.signOut();
    }
  } catch (err) {
    console.error("resetPasswordAction failed:", err);
    return {
      error: "تعذر تحديث كلمة المرور حالياً. يرجى المحاولة مرة أخرى.",
    };
  }

  redirect("/login?status=password_reset");
}

export async function logoutAction(): Promise<void> {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch (err) {
    console.error("logoutAction failed:", err);
  }
  redirect("/");
}
