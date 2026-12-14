"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, EyeOff, KeyRound, LockKeyhole } from "lucide-react";
import { cn } from "@/lib/utils";
import { resetPasswordAction } from "../actions";
import { validateNewPassword } from "../schemas";
import type { AuthActionState } from "../types";
import { AuthPageShell } from "./auth-page-shell";

const INITIAL_STATE: AuthActionState = { error: null };

export function ResetPasswordForm() {
  const [state, formAction, isPending] = React.useActionState(
    resetPasswordAction,
    INITIAL_STATE
  );
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

  const [passwordClientError, setPasswordClientError] = React.useState<
    string | undefined
  >(undefined);
  const [confirmClientError, setConfirmClientError] = React.useState<
    string | undefined
  >(undefined);

  const passwordError = passwordClientError ?? state.fieldErrors?.password;
  const confirmError =
    confirmClientError ?? state.fieldErrors?.confirmPassword;

  return (
    <AuthPageShell
      title="تعيين كلمة مرور جديدة"
      subtitle="اختر كلمة مرور قوية وجديدة لحماية حسابك في قِسمة."
      badgeText="تحديث كلمة المرور"
      badgeIcon={<KeyRound className="size-3.5" aria-hidden="true" />}
    >
      <div className="flex flex-col gap-4">
        <form action={formAction} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reset-password"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              كلمة المرور الجديدة
            </label>
            <div className="relative flex items-center">
              <LockKeyhole
                className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
                aria-hidden="true"
              />
              <input
                id="reset-password"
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
                  if (passwordClientError) {
                    setPasswordClientError(validateNewPassword(nextPassword));
                  }
                  if (confirmPassword || confirmClientError) {
                    setConfirmClientError(
                      confirmPassword && confirmPassword !== nextPassword
                        ? "كلمتا المرور غير متطابقتين."
                        : undefined
                    );
                  }
                }}
                onBlur={() =>
                  setPasswordClientError(validateNewPassword(password))
                }
                aria-invalid={Boolean(passwordError)}
                aria-describedby={
                  passwordError
                    ? "reset-password-hint reset-password-error"
                    : "reset-password-hint"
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
              id="reset-password-hint"
              className="m-0 text-xs text-(--ink-muted)"
            >
              8 أحرف على الأقل وتتضمن حرفاً ورقماً.
            </p>
            {passwordError && (
              <p
                id="reset-password-error"
                role="alert"
                className="m-0 text-xs font-semibold text-(--danger-ink)"
              >
                {passwordError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reset-confirm-password"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              تأكيد كلمة المرور الجديدة
            </label>
            <div className="relative flex items-center">
              <LockKeyhole
                className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
                aria-hidden="true"
              />
              <input
                id="reset-confirm-password"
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
                  if (confirmClientError) {
                    setConfirmClientError(
                      e.target.value !== password
                        ? "كلمتا المرور غير متطابقتين."
                        : undefined
                    );
                  }
                }}
                onBlur={() =>
                  setConfirmClientError(
                    confirmPassword && confirmPassword !== password
                      ? "كلمتا المرور غير متطابقتين."
                      : undefined
                  )
                }
                aria-invalid={Boolean(confirmError)}
                aria-describedby={
                  confirmError ? "reset-confirm-error" : undefined
                }
                placeholder="••••••••"
                className={cn(
                  "min-h-12 w-full rounded-(--qisma-radius-sm) border ps-10 pe-12 font-[family-name:var(--font-num)] text-sm text-(--ink-primary) placeholder:text-(--ink-faint) transition-colors focus:border-(--qisma-accent) focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                  confirmError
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
            {confirmError && (
              <p
                id="reset-confirm-error"
                role="alert"
                className="m-0 text-xs font-semibold text-(--danger-ink)"
              >
                {confirmError}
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
            {isPending ? "جاري تحديث كلمة المرور..." : "حفظ كلمة المرور الجديدة"}
          </button>
        </form>

        <div className="border-t border-(--border-subtle) pt-4 text-center text-sm text-(--ink-secondary)">
          <Link
            href="/forgot-password"
            className="font-semibold text-(--qisma-accent) transition-opacity hover:opacity-80"
          >
            طلب رابط استعادة جديد
          </Link>
        </div>
      </div>
    </AuthPageShell>
  );
}
