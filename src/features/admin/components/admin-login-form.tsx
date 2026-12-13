"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { adminLoginAction, type AdminLoginState } from "../actions";

const INITIAL_STATE: AdminLoginState = { error: null };

export function AdminLoginForm() {
  const [state, formAction, isPending] = React.useActionState(
    adminLoginAction,
    INITIAL_STATE
  );
  const [showPassword, setShowPassword] = React.useState(false);

  return (
    <div className="flex min-h-dvh flex-col justify-between px-4 py-6 md:px-6">
      <div className="mx-auto flex w-full max-w-[440px] items-center justify-between">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--glass-card-bg) px-3.5 text-xs font-semibold text-(--ink-secondary) transition-colors hover:border-(--border-strong) hover:text-(--ink-primary)"
        >
          <ArrowRight className="size-3.5" aria-hidden="true" />
          <span>العودة للموقع</span>
        </Link>
        <ThemeToggle />
      </div>

      <main className="mx-auto my-8 w-full max-w-[440px]">
        <div className="qisma-glass-card rounded-(--qisma-radius-lg) p-6 md:p-8">
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            <Image
              src="/brand-kit/Qisma-brand-kit/logo-ar-light.svg"
              alt="قِسمة"
              width={132}
              height={40}
              unoptimized
              className="block h-auto w-[124px] dark:hidden"
            />
            <Image
              src="/brand-kit/Qisma-brand-kit/logo-ar-dark.svg"
              alt="قِسمة"
              width={132}
              height={40}
              unoptimized
              className="hidden h-auto w-[124px] dark:block"
            />

            <span className="inline-flex items-center gap-1.5 rounded-full border border-(--mint-border) bg-(--mint-soft) px-3 py-1 text-xs font-semibold text-(--mint-ink)">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>لوحة تشغيل الأدمن</span>
            </span>

            <h1 className="m-0 text-xl font-bold text-(--ink-primary)">
              تسجيل الدخول
            </h1>
            <p className="m-0 text-sm text-(--ink-muted)">
              أدخل كلمة مرور الإدارة لمتابعة الطلبات وإيصالات التحويل.
            </p>
          </div>

          <form action={formAction} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="admin-password"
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
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="••••••••••••"
                  dir="ltr"
                  className="min-h-12 w-full rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-subtle) ps-10 pe-12 font-[family-name:var(--font-num)] text-sm text-(--ink-primary) placeholder:text-(--ink-faint) transition-colors focus:border-(--qisma-accent) focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                  }
                  className="absolute end-1.5 inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-(--ink-muted) transition-colors hover:text-(--ink-primary)"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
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
              {isPending ? "جاري التحقق..." : "دخول للوحة التحكم"}
            </button>
          </form>
        </div>
      </main>

      <p className="m-0 text-center text-xs text-(--ink-faint)">
        قِسمة MVP · بوابة تشغيل داخلية محمية
      </p>
    </div>
  );
}
