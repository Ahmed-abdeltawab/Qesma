import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";

interface AuthPageShellProps {
  title: string;
  subtitle: string;
  badgeText?: string;
  badgeIcon?: React.ReactNode;
  children: React.ReactNode;
}

export function AuthPageShell({
  title,
  subtitle,
  badgeText,
  badgeIcon,
  children,
}: AuthPageShellProps) {
  return (
    <div className="flex min-h-dvh flex-col justify-between px-4 py-6 md:px-6">
      <div className="mx-auto flex w-full max-w-[460px] items-center justify-between">
        <Link
          href="/"
          className="qisma-btn-ghost min-h-11 px-3.5 text-xs"
        >
          <ArrowRight className="size-3.5" aria-hidden="true" />
          <span>العودة للباقات</span>
        </Link>
        <ThemeToggle />
      </div>

      <main id="main-content" className="mx-auto my-8 w-full max-w-[460px]">
        <div className="qisma-glass-featured rounded-(--qisma-radius-lg) p-6 md:p-8">
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            <Link
              href="/"
              aria-label="قِسمة — الصفحة الرئيسية"
              className="inline-flex items-center rounded-full"
            >
              <BrandLogo size="lg" className="w-[124px]" />
            </Link>

            {badgeText && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-(--mint-border) bg-(--mint-soft) px-3 py-1 text-xs font-semibold text-(--mint-ink)">
                {badgeIcon}
                <span>{badgeText}</span>
              </span>
            )}

            <h1 className="m-0 text-xl font-bold text-(--ink-primary)">
              {title}
            </h1>
            <p className="m-0 text-sm leading-relaxed text-(--ink-muted)">
              {subtitle}
            </p>
          </div>

          {children}
        </div>
      </main>

      <p className="m-0 text-center text-xs text-(--ink-muted)">
        قِسمة — اشتراك كامل. سعر مقسوم.
      </p>
    </div>
  );
}

export function AuthCardSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col justify-between px-4 py-6 md:px-6">
      <div className="mx-auto flex w-full max-w-[460px] items-center justify-between">
        <div className="h-11 w-28 animate-pulse rounded-full border border-(--border-subtle) bg-(--glass-card-bg)" />
        <div className="size-10 animate-pulse rounded-full border border-(--border-subtle) bg-(--glass-card-bg)" />
      </div>

      <div className="mx-auto my-8 w-full max-w-[460px]">
        <div className="qisma-glass-card h-[440px] w-full animate-pulse rounded-(--qisma-radius-lg)" />
      </div>

      <div className="mx-auto h-4 w-40 animate-pulse rounded bg-(--surface-subtle)" />
    </div>
  );
}
