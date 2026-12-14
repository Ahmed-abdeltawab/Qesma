"use client";

import * as React from "react";
import Link from "next/link";
import { KeyRound, Mail, MailCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { forgotPasswordAction } from "../actions";
import { validateAuthEmail } from "../schemas";
import type { ForgotPasswordActionState } from "../types";
import { AuthPageShell } from "./auth-page-shell";

interface ForgotPasswordFormProps {
  errorMessage?: string | null;
}

const INITIAL_STATE: ForgotPasswordActionState = { error: null };

export function ForgotPasswordForm({ errorMessage }: ForgotPasswordFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    forgotPasswordAction,
    INITIAL_STATE
  );
  const [email, setEmail] = React.useState("");
  const [emailClientError, setEmailClientError] = React.useState<
    string | undefined
  >(undefined);
  const [dismissedSubmittedAt, setDismissedSubmittedAt] = React.useState<
    number | null
  >(null);

  const emailError = emailClientError ?? state.fieldErrors?.email;
  const formError = state.error ?? errorMessage ?? null;
  const showConfirmation = Boolean(
    !isPending &&
      state.submitted &&
      state.submittedAt !== undefined &&
      dismissedSubmittedAt !== state.submittedAt
  );

  if (showConfirmation) {
    return (
      <AuthPageShell
        title="راجع بريدك الإلكتروني"
        subtitle="أرسلنا تعليمات استعادة كلمة المرور إذا كان الحساب مسجلاً."
        badgeText="طلب الاستعادة"
        badgeIcon={<MailCheck className="size-3.5" aria-hidden="true" />}
      >
        <div className="flex flex-col gap-4">
          <div
            role="status"
            className="rounded-(--qisma-radius-sm) border border-(--mint-border) bg-(--mint-soft) p-4 text-sm leading-relaxed text-(--mint-ink)"
          >
            <p className="m-0 font-semibold">
              إذا كان البريد الإلكتروني مسجلاً لدينا، ستصلك رسالة تحتوي على رابط
              إعادة تعيين كلمة المرور خلال لحظات.
            </p>
            {state.submittedEmail && (
              <p
                dir="ltr"
                className="mt-1.5 mb-0 font-[family-name:var(--font-num)] text-xs font-bold break-all"
              >
                {state.submittedEmail}
              </p>
            )}
            <p className="mt-2 mb-0 text-xs">
              تأكد من فحص مجلد الرسائل غير المرغوب فيها (Spam) في حال عدم ظهور
              الرسالة.
            </p>
          </div>

          <Link
            href="/login"
            className="qisma-btn-primary min-h-12 w-full text-sm font-bold"
          >
            العودة لتسجيل الدخول
          </Link>

          <button
            type="button"
            onClick={() =>
              setDismissedSubmittedAt(state.submittedAt ?? Date.now())
            }
            className="qisma-btn-ghost min-h-12 w-full text-sm font-semibold"
          >
            تجربة بريد إلكتروني آخر
          </button>
        </div>
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell
      title="نسيت كلمة المرور؟"
      subtitle="أدخل بريدك الإلكتروني وسنرسل لك رابطاً آمناً لإعادة تعيين كلمة المرور."
      badgeText="استعادة الحساب"
      badgeIcon={<KeyRound className="size-3.5" aria-hidden="true" />}
    >
      <div className="flex flex-col gap-4">
        <form
          action={formAction}
          noValidate
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="forgot-email"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              البريد الإلكتروني
            </label>
            <div className="relative flex items-center">
              <Mail
                className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
                aria-hidden="true"
              />
              <input
                id="forgot-email"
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
                  if (emailClientError) {
                    setEmailClientError(validateAuthEmail(e.target.value));
                  }
                }}
                onBlur={() => setEmailClientError(validateAuthEmail(email))}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "forgot-email-error" : undefined}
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
                id="forgot-email-error"
                role="alert"
                className="m-0 text-xs font-semibold text-(--danger-ink)"
              >
                {emailError}
              </p>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-3.5 py-2.5 text-sm font-medium text-(--danger-ink)"
            >
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="qisma-btn-primary mt-1 min-h-12 w-full text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "جاري الإرسال..." : "إرسال رابط إعادة التعيين"}
          </button>
        </form>

        <div className="border-t border-(--border-subtle) pt-4 text-center text-sm text-(--ink-secondary)">
          <span>تذكرت كلمة المرور؟ </span>
          <Link
            href="/login"
            className="font-bold text-(--qisma-accent) transition-opacity hover:opacity-80"
          >
            العودة لتسجيل الدخول
          </Link>
        </div>
      </div>
    </AuthPageShell>
  );
}
