"use client";

import * as React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";
import { ThemeToggle } from "./theme-toggle";

export type FloatingNavRoute = "home" | "plans" | "share" | "track" | "account";

interface FloatingNavProps {
  activeRoute?: FloatingNavRoute;
  authSlot?: React.ReactNode;
}

export function FloatingNav({
  activeRoute = "home",
  authSlot,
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

  const activePillClasses =
    "bg-(--surface-pill-active) font-semibold text-(--ink-primary) shadow-[0_1px_4px_rgba(7,38,34,0.09)]";
  const inactivePillClasses =
    "font-medium text-(--ink-muted) hover:text-(--ink-primary)";

  const navLinkClass = (route: FloatingNavRoute) =>
    cn(
      "inline-flex min-h-9 items-center justify-center rounded-full px-3.5 text-sm whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-(--ease-out)",
      activeRoute === route ? activePillClasses : inactivePillClasses
    );

  return (
    <div className="pointer-events-none sticky top-0 z-30 px-3 pt-3 md:px-6 md:pt-4">
      <header
        className={cn(
          "qisma-glass-nav pointer-events-auto mx-auto flex min-h-[60px] max-w-[1120px] items-center justify-between gap-2 rounded-[22px] px-3 py-1.5 sm:gap-3 md:min-h-16 md:rounded-full md:ps-3.5 md:pe-2.5",
          isScrolled && "is-scrolled"
        )}
      >
        <Link
          href="/"
          aria-label="قِسمة — الرئيسية"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full px-1"
        >
          <BrandLogo size="md" />
        </Link>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-0.5 rounded-full border border-(--border-subtle) bg-(--surface-rail) p-1 md:inline-flex"
        >
          <Link
            href="/"
            aria-current={activeRoute === "home" ? "page" : undefined}
            className={navLinkClass("home")}
          >
            الرئيسية
          </Link>
          <Link
            href="/plans"
            aria-current={activeRoute === "plans" ? "page" : undefined}
            className={navLinkClass("plans")}
          >
            الباقات
          </Link>
          <Link
            href="/track"
            aria-current={activeRoute === "track" ? "page" : undefined}
            className={navLinkClass("track")}
          >
            تتبع طلبي
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/share"
            aria-current={activeRoute === "share" ? "page" : undefined}
            className={cn(
              "hidden min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-[background-color,border-color,color] duration-200 ease-(--ease-out) md:inline-flex",
              activeRoute === "share"
                ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-primary) hover:border-(--border-strong) hover:bg-(--glass-card-hover-bg)"
            )}
          >
            <Plus className="size-4" strokeWidth={2.3} aria-hidden="true" />
            <span>شارك باقتك</span>
          </Link>

          {authSlot}

          <ThemeToggle />
        </div>
      </header>
    </div>
  );
}
