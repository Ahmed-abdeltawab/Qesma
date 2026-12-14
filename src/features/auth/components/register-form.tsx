"use client";

import * as React from "react";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  MailCheck,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { registerAction, resendVerificationEmailAction } from "../actions";
import { DEFAULT_AUTH_REDIRECT } from "../redirect";
import {
  validateAuthEmail,
  validateFullName,
  validateNewPassword,
  validateOptionalWhatsapp,
} from "../schemas";
import type { RegisterActionState, ResendVerificationState } from "../types";
import { AuthPageShell } from "./auth-page-shell";

interface RegisterFormProps {
  nextPath?: string;
}

const INITIAL_REGISTER_STATE: RegisterActionState = { error: null };
const INITIAL_RESEND_STATE: ResendVerificationState = {
  ok: false,
  message: null,
};

export function RegisterForm({
  nextPath = DEFAULT_AUTH_REDIRECT,
}: RegisterFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    registerAction,
    INITIAL_REGISTER_STATE
  );
  const [resendState, resendAction, isResending] = React.useActionState(
    resendVerificationEmailAction,
    INITIAL_RESEND_STATE
  );

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

  const [clientErrors, setClientErrors] = React.useState<
    Record<string, string | undefined>
  >({});

  const setFieldClientError = (field: string, msg: string | undefined) => {
    setClientErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const getFieldError = (field: string) =>
    clientErrors[field] ?? state.fieldErrors?.[field];

  const loginHref =
    nextPath !== DEFAULT_AUTH_REDIRECT
      ? `/login?next=${encodeURIComponent(nextPath)}`
      : "/login";

  if (state.requiresEmailVerification && state.submittedEmail) {
    return (
      <AuthPageShell
        title="تأكيد البريد الإلكتروني"
        subtitle="خطوة أخيرة لتفعيل حسابك والوصول إلى طلباتك واشتراكاتك."
        badgeText="رابط التفعيل مرسل"
        badgeIcon={<MailCheck className="size-3.5" aria-hidden="true" />}
      >
        <div className="flex flex-col gap-4">
          <div className="rounded-(--qisma-radius-sm) border border-(--mint-border) bg-(--mint-soft) p-4 text-sm leading-relaxed text-(--mint-ink)">
            <p className="m-0 font-semibold">
              أرسلنا رابط تأكيد الحساب إلى البريد الإلكتروني:
            </p>
            <p
              dir="ltr"
              className="mt-1 mb-0 font-[family-name:var(--font-num)] font-bold break-all"
            >
              {state.submittedEmail}
            </p>
            <p className="mt-2 mb-0 text-xs">
              افتح رسالة التفعيل واضغط على الرابط لإكمال الدخول. تحقق من مجلد
              الرسائل غير المرغوب فيها (Spam) إذا لم تجد الرسالة خلال دقيقة.
            </p>
          </div>

          {resendState.message && (
            <div
              role="status"
              className={cn(
                "rounded-(--qisma-radius-sm) border px-3.5 py-2.5 text-xs font-semibold",
                resendState.ok
                  ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                  : "border-(--danger-border) bg-(--danger-bg) text-(--danger-ink)"
              )}
            >
              {resendState.message}
            </div>
          )}

          <form action={resendAction} className="flex flex-col gap-2">
            <input type="hidden" name="email" value={state.submittedEmail} />
            <input type="hidden" name="next" value={nextPath} />
            <button
              type="submit"
              disabled={isResending}
              className="qisma-btn-ghost min-h-12 w-full text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isResending
                ? "جاري إعادة الإرسال..."
                : "إعادة إرسال رابط التأكيد"}
            </button>
          </form>

          <Link
            href={loginHref}
            className="qisma-btn-primary min-h-12 w-full text-sm font-bold"
          >
            الانتقال لتسجيل الدخول
          </Link>
        </div>
      </AuthPageShell>
    );
  }

  const fullNameError = getFieldError("fullName");
  const emailError = getFieldError("email");
  const phoneError = getFieldError("phone");
  const passwordError = getFieldError("password");
  const confirmPasswordError = getFieldError("confirmPassword");

  return (
    <AuthPageShell
      title="إنشاء حساب جديد"
      subtitle="احفظ اشتراكاتك وتابع حالة طلباتك في مكان واحد."
      badgeText="حساب مجاني في ثوانٍ"
      badgeIcon={<ShieldCheck className="size-3.5" aria-hidden="true" />}
    >
      <div className="flex flex-col gap-4">
        <form action={formAction} noValidate className="flex flex-col gap-3.5">
          <input type="hidden" name="next" value={nextPath} />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="register-fullname"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              الاسم الكامل
            </label>
            <div className="relative flex items-center">
              <User
                className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
                aria-hidden="true"
              />
              <input
                id="register-fullname"
                name="fullName"
                type="text"
                autoComplete="name"
                maxLength={80}
                required
                disabled={isPending}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (clientErrors.fullName) {
                    setFieldClientError(
                      "fullName",
                      validateFullName(e.target.value)
                    );
                  }
                }}
                onBlur={() =>
                  setFieldClientError("fullName", validateFullName(fullName))
                }
                aria-invalid={Boolean(fullNameError)}
                aria-describedby={
                  fullNameError ? "register-fullname-error" : undefined
                }
                placeholder="مثال: أحمد محمود"
                className={cn(
                  "min-h-12 w-full rounded-(--qisma-radius-sm) border ps-10 pe-3.5 text-sm text-(--ink-primary) placeholder:text-(--ink-faint) transition-colors focus:border-(--qisma-accent) focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                  fullNameError
                    ? "border-(--danger-border) bg-(--danger-bg)"
                    : "border-(--border-subtle) bg-(--surface-subtle) hover:border-(--border-strong)"
                )}
              />
            </div>
            {fullNameError && (
              <p
                id="register-fullname-error"
                role="alert"
                className="m-0 text-xs font-semibold text-(--danger-ink)"
              >
                {fullNameError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="register-email"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              البريد الإلكتروني الشخصي
            </label>
            <div className="relative flex items-center">
              <Mail
                className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
                aria-hidden="true"
              />
              <input
                id="register-email"
                name="email"
                type="email"
                dir="ltr"
                inputMode="email"
                autoComplete="email"
                maxLength={254}
                required
                disabled={isPending}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (clientErrors.email) {
                    setFieldClientError(
                      "email",
                      validateAuthEmail(e.target.value)
                    );
                  }
                }}
                onBlur={() =>
                  setFieldClientError("email", validateAuthEmail(email))
                }
                aria-invalid={Boolean(emailError)}
                aria-describedby={
                  emailError ? "register-email-error" : undefined
                }
                placeholder="name@example.com"
                className={cn(
                  "min-h-12 w-full rounded-(--qisma-radius-sm) border ps-10 pe-3.5 text-sm text-(--ink-primary) placeholder:text-(--ink-faint) transition-colors focus:border-(--qisma-accent) focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                  emailError
                    ? "border-(--danger-border) bg-(--danger-bg)"
                    : "border-(--border-subtle) bg-(--surface-subtle) hover:border-(--border-strong)"
                )}
              />
            </div>
            {emailError && (
              <p
                id="register-email-error"
                role="alert"
                className="m-0 text-xs font-semibold text-(--danger-ink)"
              >
                {emailError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="register-phone"
                className="text-sm font-semibold text-(--ink-primary)"
              >
                رقم الواتساب المصري
              </label>
              <span className="text-xs font-medium text-(--ink-muted)">
                اختياري
              </span>
            </div>
            <div className="relative flex items-center">
              <Phone
                className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
                aria-hidden="true"
              />
              <input
                id="register-phone"
                name="phone"
                type="tel"
                dir="ltr"
                inputMode="tel"
                autoComplete="tel"
                maxLength={32}
                disabled={isPending}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (clientErrors.phone) {
                    setFieldClientError(
                      "phone",
                      validateOptionalWhatsapp(e.target.value)
                    );
                  }
                }}
                onBlur={() =>
                  setFieldClientError("phone", validateOptionalWhatsapp(phone))
                }
                aria-invalid={Boolean(phoneError)}
                aria-describedby={
                  phoneError ? "register-phone-error" : undefined
                }
                placeholder="01012345678"
                className={cn(
                  "min-h-12 w-full rounded-(--qisma-radius-sm) border ps-10 pe-3.5 font-[family-name:var(--font-num)] text-sm text-(--ink-primary) placeholder:text-(--ink-faint) transition-colors focus:border-(--qisma-accent) focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                  phoneError
                    ? "border-(--danger-border) bg-(--danger-bg)"
                    : "border-(--border-subtle) bg-(--surface-subtle) hover:border-(--border-strong)"
                )}
              />
            </div>
            {phoneError && (
              <p
                id="register-phone-error"
                role="alert"
                className="m-0 text-xs font-semibold text-(--danger-ink)"
              >
                {phoneError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="register-password"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              كلمة المرور
            </label>
            <div className="relative flex items-center">
              <LockKeyhole
                className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
                aria-hidden="true"
              />
              <input
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                dir="ltr"
                autoComplete="new-password"
                maxLength={72}
                required
                disabled={isPending}
                value={password}
                onChange={(e) => {
                  const nextPassword = e.target.value;
                  setPassword(nextPassword);
                  if (clientErrors.password) {
                    setFieldClientError(
                      "password",
                      validateNewPassword(nextPassword)
                    );
                  }
                  if (confirmPassword || clientErrors.confirmPassword) {
                    setFieldClientError(
                      "confirmPassword",
                      confirmPassword && confirmPassword !== nextPassword
                        ? "كلمتا المرور غير متطابقتين."
                        : undefined
                    );
                  }
                }}
                onBlur={() =>
                  setFieldClientError("password", validateNewPassword(password))
                }
                aria-invalid={Boolean(passwordError)}
                aria-describedby={
                  passwordError
                    ? "register-password-hint register-password-error"
                    : "register-password-hint"
                }
                placeholder="••••••••"
                className={cn(
                  "min-h-12 w-full rounded-(--qisma-radius-sm) border ps-10 pe-12 font-[family-name:var(--font-num)] text-sm text-(--ink-primary) placeholder:text-(--ink-faint) transition-colors focus:border-(--qisma-accent) focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                  passwordError
                    ? "border-(--danger-border) bg-(--danger-bg)"
                    : "border-(--border-subtle) bg-(--surface-subtle) hover:border-(--border-strong)"
                )}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                }
                className="absolute end-0.5 inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-(--ink-muted) transition-colors hover:text-(--ink-primary)"
              >
                {showPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <p
              id="register-password-hint"
              className="m-0 text-xs text-(--ink-muted)"
            >
              8 أحرف على الأقل وتتضمن حرفاً ورقماً.
            </p>
            {passwordError && (
              <p
                id="register-password-error"
                role="alert"
                className="m-0 text-xs font-semibold text-(--danger-ink)"
              >
                {passwordError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="register-confirm-password"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              تأكيد كلمة المرور
            </label>
            <div className="relative flex items-center">
              <LockKeyhole
                className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
                aria-hidden="true"
              />
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                dir="ltr"
                autoComplete="new-password"
                maxLength={72}
                required
                disabled={isPending}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (clientErrors.confirmPassword) {
                    setFieldClientError(
                      "confirmPassword",
                      e.target.value !== password
                        ? "كلمتا المرور غير متطابقتين."
                        : undefined
                    );
                  }
                }}
                onBlur={() =>
                  setFieldClientError(
                    "confirmPassword",
                    confirmPassword && confirmPassword !== password
                      ? "كلمتا المرور غير متطابقتين."
                      : undefined
                  )
                }
                aria-invalid={Boolean(confirmPasswordError)}
                aria-describedby={
                  confirmPasswordError
                    ? "register-confirm-password-error"
                    : undefined
                }
                placeholder="••••••••"
                className={cn(
                  "min-h-12 w-full rounded-(--qisma-radius-sm) border ps-10 pe-12 font-[family-name:var(--font-num)] text-sm text-(--ink-primary) placeholder:text-(--ink-faint) transition-colors focus:border-(--qisma-accent) focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                  confirmPasswordError
                    ? "border-(--danger-border) bg-(--danger-bg)"
                    : "border-(--border-subtle) bg-(--surface-subtle) hover:border-(--border-strong)"
                )}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword
                    ? "إخفاء تأكيد كلمة المرور"
                    : "إظهار تأكيد كلمة المرور"
                }
                className="absolute end-0.5 inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-(--ink-muted) transition-colors hover:text-(--ink-primary)"
              >
                {showConfirmPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {confirmPasswordError && (
              <p
                id="register-confirm-password-error"
                role="alert"
                className="m-0 text-xs font-semibold text-(--danger-ink)"
              >
                {confirmPasswordError}
              </p>
            )}
          </div>

          {state.error && (
            <div
              role="alert"
              className="rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-3.5 py-2.5 text-sm font-medium text-(--danger-ink)"
            >
              {state.error}
            </div>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="qisma-btn-primary mt-1 min-h-12 w-full text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "جاري إنشاء الحساب..." : "إنشاء الحساب"}
          </button>
        </form>

        <div className="border-t border-(--border-subtle) pt-4 text-center text-sm text-(--ink-secondary)">
          <span>لديك حساب بالفعل؟ </span>
          <Link
            href={loginHref}
            className="font-bold text-(--qisma-accent) transition-opacity hover:opacity-80"
          >
            تسجيل الدخول
          </Link>
        </div>
      </div>
    </AuthPageShell>
  );
}
