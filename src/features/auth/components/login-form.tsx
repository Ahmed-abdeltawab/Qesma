"use client";

import * as React from "react";
import { AlertCircle, Loader2, Mail, ShieldCheck } from "lucide-react";
import { signInWithGoogleAction } from "../actions";
import { DEFAULT_AUTH_REDIRECT } from "../redirect";
import type { AuthActionState } from "../types";
import { AuthPageShell } from "./auth-page-shell";

interface LoginFormProps {
  nextPath?: string;
  errorMessage?: string | null;
}

const INITIAL_STATE: AuthActionState = { error: null };

function GoogleGlyph() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M21.8 12.23c0-.68-.06-1.36-.18-2.02H12v3.83h5.5a4.7 4.7 0 0 1-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.46Z"
        fill="#4285F4"
      />
      <path
        d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22Z"
        fill="#34A853"
      />
      <path
        d="M6.3 13.74a5.98 5.98 0 0 1 0-3.82V7.28H2.89a10 10 0 0 0 0 9.1l3.41-2.64Z"
        fill="#FBBC05"
      />
      <path
        d="M12 6.06c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.03 14.75 2 12 2a10 10 0 0 0-9.11 5.28l3.41 2.64C7.1 7.85 9.35 6.06 12 6.06Z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function LoginForm({
  nextPath = DEFAULT_AUTH_REDIRECT,
  errorMessage,
}: LoginFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    signInWithGoogleAction,
    INITIAL_STATE
  );

  const formError = state.error ?? errorMessage ?? null;

  return (
    <AuthPageShell
      title="تسجيل الدخول بحساب Google"
      subtitle="سجّل دخولك بضغطة واحدة لمتابعة اشتراكاتك أو مشاركة مقاعد باقتك العائلية."
      badgeText="دخول آمن عبر Google"
      badgeIcon={<ShieldCheck className="size-3.5" aria-hidden="true" />}
    >
      <div className="flex flex-col gap-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-3.5 py-2.5 text-sm font-medium text-(--danger-ink)"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{formError}</span>
          </div>
        )}

        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={nextPath} />

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-(--border-strong) bg-(--surface-pill-active) px-5 text-sm font-bold text-(--ink-primary) shadow-[0_2px_10px_rgba(7,38,34,0.08)] transition-[transform,background-color,border-color,opacity] duration-200 hover:border-(--qisma-accent) disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isPending ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                <span>جاري التحويل إلى Google…</span>
              </>
            ) : (
              <>
                <GoogleGlyph />
                <span>المتابعة بحساب Google</span>
              </>
            )}
          </button>
        </form>

        <div className="flex items-start gap-2.5 rounded-(--qisma-radius-sm) border border-(--mint-border) bg-(--mint-soft) px-3.5 py-3 text-xs leading-relaxed font-medium text-(--mint-ink)">
          <Mail
            className="mt-0.5 size-4 shrink-0 text-(--qisma-accent)"
            aria-hidden="true"
          />
          <span>
            يمكنك لاحقاً عند الدفع تعديل إيميل استلام الدعوة لأي بريد آخر (مثل{" "}
            <span dir="ltr" className="font-[family-name:var(--font-num)]">
              @icloud.com
            </span>{" "}
            أو{" "}
            <span dir="ltr" className="font-[family-name:var(--font-num)]">
              @outlook.com
            </span>
            ) مع بقاء حسابك مرتبطاً بـ Google.
          </span>
        </div>
      </div>
    </AuthPageShell>
  );
}
