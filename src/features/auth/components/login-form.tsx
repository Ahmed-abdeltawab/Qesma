"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { loginAction } from "../actions";
import { DEFAULT_AUTH_REDIRECT } from "../redirect";
import { validateAuthEmail } from "../schemas";
import type { AuthActionState } from "../types";
import { AuthPageShell } from "./auth-page-shell";

interface LoginFormProps {
  nextPath?: string;
  statusMessage?: string | null;
  errorMessage?: string | null;
}

const INITIAL_STATE: AuthActionState = { error: null };

export function LoginForm({
  nextPath = DEFAULT_AUTH_REDIRECT,
  statusMessage,
  errorMessage,
}: LoginFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    loginAction,
    INITIAL_STATE
  );
  const [email, setEmail] = React.useState("");
  const [emailClientError, setEmailClientError] = React.useState<
    string | undefined
  >(undefined);
  const [showPassword, setShowPassword] = React.useState(false);

  const emailError = emailClientError ?? state.fieldErrors?.email;
  const passwordError = state.fieldErrors?.password;
  const formError = state.error ?? errorMessage ?? null;

  const registerHref =
    nextPath !== DEFAULT_AUTH_REDIRECT
      ? `/register?next=${encodeURIComponent(nextPath)}`
      : "/register";

  return (
    <AuthPageShell
      title="تسجيل الدخول"
      subtitle="تابع اشتراكاتك وطلباتك في قِسمة بسهولة وأمان."
      badgeText="حساب المشترك"
      badgeIcon={<ShieldCheck className="size-3.5" aria-hidden="true" />}
    >
      <div className="flex flex-col gap-4">
        {statusMessage && !formError && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-(--qisma-radius-sm) border border-(--mint-border) bg-(--mint-soft) px-3.5 py-2.5 text-sm font-medium text-(--mint-ink)"
          >
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0 text-(--qisma-accent)"
              aria-hidden="true"
            />
            <span>{statusMessage}</span>
          </div>
        )}

        <form action={formAction} noValidate className="flex flex-col gap-4">
          <input type="hidden" name="next" value={nextPath} />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="login-email"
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
                id="login-email"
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
                aria-describedby={emailError ? "login-email-error" : undefined}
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
                id="login-email-error"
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
                htmlFor="login-password"
                className="text-sm font-semibold text-(--ink-primary)"
              >
                كلمة المرور
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-(--qisma-accent) transition-opacity hover:opacity-80"
              >
                نسيت كلمة المرور؟
              </Link>
            </div>
            <div className="relative flex items-center">
              <LockKeyhole
                className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
                aria-hidden="true"
              />
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                dir="ltr"
                autoComplete="current-password"
                maxLength={72}
                required
                disabled={isPending}
                aria-invalid={Boolean(passwordError)}
                aria-describedby={
                  passwordError ? "login-password-error" : undefined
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
            {passwordError && (
              <p
                id="login-password-error"
                role="alert"
                className="m-0 text-xs font-semibold text-(--danger-ink)"
              >
                {passwordError}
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
            {isPending ? "جاري تسجيل الدخول..." : "دخول إلى حسابي"}
          </button>
        </form>

        <div className="border-t border-(--border-subtle) pt-4 text-center text-sm text-(--ink-secondary)">
          <span>ليس لديك حساب بعد؟ </span>
          <Link
            href={registerHref}
            className="font-bold text-(--qisma-accent) transition-opacity hover:opacity-80"
          >
            إنشاء حساب جديد
          </Link>
        </div>
      </div>
    </AuthPageShell>
  );
}
