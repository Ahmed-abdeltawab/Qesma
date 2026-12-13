"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Clock3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

interface FloatingNavProps {
  onOpenOwner?: () => void;
  activeRoute?: "home" | "track";
}

export function FloatingNav({
  onOpenOwner,
  activeRoute = "home",
}: FloatingNavProps) {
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
          "qisma-glass-nav pointer-events-auto mx-auto flex min-h-[60px] max-w-[1120px] items-center justify-between gap-3 rounded-[22px] px-3 py-1.5 md:min-h-16 md:rounded-full md:ps-3.5 md:pe-2.5",
          isScrolled && "is-scrolled"
        )}
      >
        <Link
          href={activeRoute === "home" ? "#top" : "/"}
          aria-label="قِسمة — الصفحة الرئيسية"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full px-1"
        >
          <Image
            src="/brand-kit/Qisma-brand-kit/logo-ar-light.svg"
            alt="قِسمة"
            width={136}
            height={42}
            unoptimized
            className="block h-auto w-[120px] md:w-[136px] dark:hidden"
          />
          <Image
            src="/brand-kit/Qisma-brand-kit/logo-ar-dark.svg"
            alt="قِسمة"
            width={136}
            height={42}
            unoptimized
            className="hidden h-auto w-[120px] md:w-[136px] dark:block"
          />
        </Link>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-0.5 rounded-full border border-(--border-subtle) bg-(--surface-rail) p-1 md:inline-flex"
        >
          <Link
            href={activeRoute === "home" ? "#catalog" : "/#catalog"}
            className={cn(
              "inline-flex min-h-9 items-center justify-center rounded-full px-4 text-sm transition-[background-color,color,box-shadow] duration-200 ease-(--ease-out)",
              activeRoute === "home"
                ? "bg-(--surface-pill-active) font-semibold text-(--ink-primary) shadow-[0_1px_4px_rgba(15,23,42,0.08)]"
                : "font-medium text-(--ink-muted) hover:text-(--ink-primary)"
            )}
          >
            الباقات
          </Link>
          <Link
            href={activeRoute === "home" ? "#how-it-works" : "/#how-it-works"}
            className="inline-flex min-h-9 items-center justify-center rounded-full px-4 text-sm font-medium text-(--ink-muted) transition-[background-color,color,box-shadow] duration-200 ease-(--ease-out) hover:text-(--ink-primary)"
          >
            إزاي بتشتغل
          </Link>
          <Link
            href="/track"
            className={cn(
              "inline-flex min-h-9 items-center justify-center rounded-full px-4 text-sm transition-[background-color,color,box-shadow] duration-200 ease-(--ease-out)",
              activeRoute === "track"
                ? "bg-(--surface-pill-active) font-semibold text-(--ink-primary) shadow-[0_1px_4px_rgba(15,23,42,0.08)]"
                : "font-medium text-(--ink-muted) hover:text-(--ink-primary)"
            )}
          >
            تتبع طلبي
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/track"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3 text-[0.8125rem] font-semibold text-(--ink-primary) md:hidden"
          >
            <Clock3 className="size-[15px]" aria-hidden="true" />
            <span>تتبع طلبي</span>
          </Link>

          {onOpenOwner ? (
            <button
              type="button"
              onClick={onOpenOwner}
              className="hidden min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-4 text-sm font-semibold text-(--ink-primary) transition-[background-color,border-color] duration-200 ease-(--ease-out) hover:border-(--border-strong) hover:bg-(--glass-card-hover-bg) md:inline-flex"
            >
              <span>شارك باقتك</span>
            </button>
          ) : (
            <Link
              href="/#owner-banner"
              className="hidden min-h-10 items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-4 text-sm font-semibold text-(--ink-primary) transition-[background-color,border-color] duration-200 ease-(--ease-out) hover:border-(--border-strong) hover:bg-(--glass-card-hover-bg) md:inline-flex"
            >
              <span>شارك باقتك</span>
            </Link>
          )}

          <ThemeToggle />
        </div>
      </header>
    </div>
  );
}
