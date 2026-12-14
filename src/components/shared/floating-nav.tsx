"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";
import { ThemeToggle } from "./theme-toggle";

interface FloatingNavProps {
  onOpenOwner?: () => void;
  activeRoute?: "home" | "track";
  authSlot?: React.ReactNode;
}

type ActiveNavSection = "catalog" | "how-it-works" | "faq";

export function FloatingNav({
  onOpenOwner,
  activeRoute = "home",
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
    if (activeRoute !== "home") {
      return;
    }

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
  }, [activeRoute]);

  const activePillClasses =
    "bg-(--surface-pill-active) font-semibold text-(--ink-primary) shadow-[0_1px_4px_rgba(7,38,34,0.09)]";
  const inactivePillClasses =
    "font-medium text-(--ink-muted) hover:text-(--ink-primary)";

  const navLinkClass = (section: ActiveNavSection) =>
    cn(
      "inline-flex min-h-9 items-center justify-center rounded-full px-3.5 text-sm whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-(--ease-out)",
      activeRoute === "home" && activeSection === section
        ? activePillClasses
        : inactivePillClasses
    );

  const ownerControlClasses =
    "hidden min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-4 text-sm font-semibold whitespace-nowrap text-(--ink-primary) transition-[background-color,border-color] duration-200 ease-(--ease-out) hover:border-(--border-strong) hover:bg-(--glass-card-hover-bg) md:inline-flex";

  return (
    <div className="pointer-events-none sticky top-0 z-30 px-3 pt-3 md:px-6 md:pt-4">
      <header
        className={cn(
          "qisma-glass-nav pointer-events-auto mx-auto flex min-h-[60px] max-w-[1120px] items-center justify-between gap-2 rounded-[22px] px-3 py-1.5 sm:gap-3 md:min-h-16 md:rounded-full md:ps-3.5 md:pe-2.5",
          isScrolled && "is-scrolled"
        )}
      >
        <Link
          href={activeRoute === "home" ? "#top" : "/"}
          aria-label="قِسمة — الصفحة الرئيسية"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full px-1"
        >
          <BrandLogo size="md" />
        </Link>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-0.5 rounded-full border border-(--border-subtle) bg-(--surface-rail) p-1 md:inline-flex"
        >
          <Link
            href={activeRoute === "home" ? "#catalog" : "/#catalog"}
            onClick={() => setActiveSection("catalog")}
            className={navLinkClass("catalog")}
          >
            الباقات
          </Link>
          <Link
            href={activeRoute === "home" ? "#how-it-works" : "/#how-it-works"}
            onClick={() => setActiveSection("how-it-works")}
            className={navLinkClass("how-it-works")}
          >
            إزاي بتشتغل
          </Link>
          <Link
            href={activeRoute === "home" ? "#faq" : "/#faq"}
            onClick={() => setActiveSection("faq")}
            className={navLinkClass("faq")}
          >
            الأسئلة الشائعة
          </Link>
          <Link
            href="/track"
            aria-current={activeRoute === "track" ? "page" : undefined}
            className={cn(
              "inline-flex min-h-9 items-center justify-center rounded-full px-3.5 text-sm whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-(--ease-out)",
              activeRoute === "track" ? activePillClasses : inactivePillClasses
            )}
          >
            تتبع طلبي
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {onOpenOwner ? (
            <button
              type="button"
              onClick={onOpenOwner}
              className={ownerControlClasses}
            >
              <span>شارك باقتك</span>
            </button>
          ) : (
            <Link href="/#owner-banner" className={ownerControlClasses}>
              <span>شارك باقتك</span>
            </Link>
          )}

          {authSlot}

          <ThemeToggle />
        </div>
      </header>
    </div>
  );
}
