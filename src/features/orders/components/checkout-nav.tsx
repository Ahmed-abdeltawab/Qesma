"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { cn } from "@/lib/utils";

export function CheckoutNav() {
  const [isScrolled, setIsScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 14);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="pointer-events-none sticky top-0 z-30 px-3 pt-3 md:px-6 md:pt-4">
      <header
        className={cn(
          "qisma-glass-nav pointer-events-auto mx-auto flex min-h-[60px] max-w-[1120px] items-center justify-between gap-2 rounded-[22px] px-3 py-1.5 md:min-h-16 md:rounded-full md:ps-3.5 md:pe-2.5",
          isScrolled && "is-scrolled"
        )}
      >
        <Link
          href="/"
          aria-label="قِسمة — العودة للرئيسية"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full px-1"
        >
          <Image
            src="/brand-kit/Qisma-brand-kit/logo-ar-light.svg"
            alt="قِسمة"
            width={132}
            height={41}
            unoptimized
            className="block h-auto w-[108px] md:w-[132px] dark:hidden"
          />
          <Image
            src="/brand-kit/Qisma-brand-kit/logo-ar-dark.svg"
            alt="قِسمة"
            width={132}
            height={41}
            unoptimized
            className="hidden h-auto w-[108px] md:w-[132px] dark:block"
          />
        </Link>

        <div
          aria-hidden="true"
          className="hidden min-h-9 items-center gap-2 rounded-full border border-(--border-subtle) bg-(--surface-rail) px-3.5 text-[0.8125rem] font-medium text-(--ink-secondary) lg:inline-flex"
        >
          <span className="size-2 shrink-0 rounded-full bg-(--accent-bright) shadow-[0_0_0_3px_var(--mint-soft)]" />
          <span>طلب سريع بدون تسجيل حساب · دعوة رسمية لإيميلك</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3.5 text-[0.8125rem] font-semibold whitespace-nowrap text-(--ink-primary) transition-[background-color,border-color] duration-180 ease-(--ease-out) hover:border-(--border-strong) hover:bg-(--glass-card-hover-bg) md:min-h-10 md:px-4 md:text-sm"
          >
            <span>← العودة للباقات</span>
          </Link>

          <ThemeToggle />
        </div>
      </header>
    </div>
  );
}
