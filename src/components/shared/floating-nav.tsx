"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";
import { ThemeToggle } from "./theme-toggle";

interface FloatingNavProps {
  onOpenTrack: () => void;
  onOpenOwner: () => void;
  authSlot?: React.ReactNode;
}

type ActiveNavSection = "catalog" | "how-it-works" | "faq";

export function FloatingNav({
  onOpenTrack,
  onOpenOwner,
  authSlot,
}: FloatingNavProps) {
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [activeSection, setActiveSection] =
    React.useState<ActiveNavSection>("catalog");

  React.useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 14);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    const sectionIds: ActiveNavSection[] = ["catalog", "how-it-works", "faq"];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0 || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target.id) {
          const nextId = visible[0].target.id as ActiveNavSection;
          setActiveSection(nextId);
        }
      },
      {
        rootMargin: "-25% 0px -55% 0px",
        threshold: [0.1, 0.35, 0.6],
      }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const navLinkClass = (section: ActiveNavSection) =>
    cn(
      "inline-flex min-h-9 items-center justify-center rounded-full px-3.5 text-sm whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-(--ease-out)",
      activeSection === section
        ? "bg-(--surface-pill-active) font-semibold text-(--ink-primary) shadow-[0_1px_4px_rgba(7,38,34,0.09)]"
        : "font-medium text-(--ink-muted) hover:text-(--ink-primary)"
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
          href="#top"
          aria-label="قِسمة — الصفحة الرئيسية"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full px-1"
        >
          <BrandLogo size="md" />
        </Link>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-0.5 rounded-full border border-(--border-subtle) bg-(--surface-rail) p-1 md:inline-flex"
        >
          <a
            href="#catalog"
            onClick={() => setActiveSection("catalog")}
            className={navLinkClass("catalog")}
          >
            الباقات
          </a>
          <a
            href="#how-it-works"
            onClick={() => setActiveSection("how-it-works")}
            className={navLinkClass("how-it-works")}
          >
            إزاي بتشتغل
          </a>
          <a
            href="#faq"
            onClick={() => setActiveSection("faq")}
            className={navLinkClass("faq")}
          >
            الأسئلة الشائعة
          </a>
          <button
            type="button"
            onClick={onOpenTrack}
            className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap text-(--ink-muted) transition-[background-color,color,box-shadow] duration-200 ease-(--ease-out) hover:text-(--ink-primary)"
          >
            تتبع طلبي
          </button>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenOwner}
            className="hidden min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-4 text-sm font-semibold whitespace-nowrap text-(--ink-primary) transition-[background-color,border-color] duration-200 ease-(--ease-out) hover:border-(--border-strong) hover:bg-(--glass-card-hover-bg) md:inline-flex"
          >
            <span>شارك باقتك</span>
          </button>

          {authSlot}

          <ThemeToggle />
        </div>
      </header>
    </div>
  );
}
