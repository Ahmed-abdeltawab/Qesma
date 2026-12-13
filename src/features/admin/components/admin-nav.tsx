"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { BarChart3, ClipboardList, LogOut, RefreshCw, Users } from "lucide-react";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { cn } from "@/lib/utils";
import { adminLogoutAction } from "../actions";
import type { AdminTab } from "../types";

interface AdminNavProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  pendingCount: number;
  uncontactedWaitlistCount: number;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function AdminNav({
  activeTab,
  onTabChange,
  pendingCount,
  uncontactedWaitlistCount,
  isRefreshing,
  onRefresh,
}: AdminNavProps) {
  const [isScrolled, setIsScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const tabs: {
    id: AdminTab;
    label: string;
    badge?: number;
    icon: React.ReactNode;
  }[] = [
    {
      id: "orders",
      label: "الطلبات",
      badge: pendingCount > 0 ? pendingCount : undefined,
      icon: <ClipboardList className="size-4" aria-hidden="true" />,
    },
    {
      id: "waitlist",
      label: "قائمة المُلاك",
      badge: uncontactedWaitlistCount > 0 ? uncontactedWaitlistCount : undefined,
      icon: <Users className="size-4" aria-hidden="true" />,
    },
    {
      id: "metrics",
      label: "المؤشرات",
      icon: <BarChart3 className="size-4" aria-hidden="true" />,
    },
  ];

  return (
    <div className="pointer-events-none sticky top-0 z-30 px-3 pt-3 md:px-6 md:pt-4">
      <header
        className={cn(
          "qisma-glass-nav pointer-events-auto mx-auto flex max-w-[1160px] flex-col gap-2.5 rounded-[22px] px-3 py-2 md:min-h-16 md:flex-row md:items-center md:justify-between md:rounded-full md:ps-4 md:pe-2.5",
          isScrolled && "is-scrolled"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              aria-label="عرض الموقع"
              className="inline-flex min-h-10 items-center rounded-full px-1"
            >
              <Image
                src="/brand-kit/Qisma-brand-kit/logo-ar-light.svg"
                alt="قِسمة"
                width={116}
                height={36}
                unoptimized
                className="block h-auto w-[104px] md:w-[114px] dark:hidden"
              />
              <Image
                src="/brand-kit/Qisma-brand-kit/logo-ar-dark.svg"
                alt="قِسمة"
                width={116}
                height={36}
                unoptimized
                className="hidden h-auto w-[104px] md:w-[114px] dark:block"
              />
            </Link>
            <span className="inline-flex items-center rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-0.5 text-[0.72rem] font-bold text-(--mint-ink)">
              الأدمن
            </span>
          </div>

          <div className="flex items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="تحديث البيانات"
              className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-primary) transition-colors hover:border-(--border-strong)"
            >
              <RefreshCw
                className={cn("size-4", isRefreshing && "animate-spin")}
                aria-hidden="true"
              />
            </button>
            <ThemeToggle />
            <form action={adminLogoutAction}>
              <button
                type="submit"
                aria-label="تسجيل الخروج"
                className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-secondary) transition-colors hover:border-(--danger-border) hover:text-(--danger-ink)"
              >
                <LogOut className="size-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>

        <nav
          aria-label="أقسام لوحة الأدمن"
          className="grid grid-cols-3 gap-1 rounded-full border border-(--border-subtle) bg-(--surface-rail) p-1 md:inline-flex md:items-center"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  "inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-all duration-200 md:px-4 md:text-sm",
                  isActive
                    ? "bg-(--surface-pill-active) text-(--ink-primary) shadow-[0_1px_4px_rgba(15,23,42,0.08)]"
                    : "text-(--ink-muted) hover:text-(--ink-primary)"
                )}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    dir="ltr"
                    className={cn(
                      "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-[family-name:var(--font-num)] text-[0.7rem] font-bold tabular-nums",
                      tab.id === "orders"
                        ? "bg-(--status-pending-bg) text-(--status-pending-ink)"
                        : "bg-(--mint-soft) text-(--mint-ink)"
                    )}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="تحديث البيانات"
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3.5 text-xs font-semibold text-(--ink-primary) transition-colors hover:border-(--border-strong)"
          >
            <RefreshCw
              className={cn("size-3.5", isRefreshing && "animate-spin")}
              aria-hidden="true"
            />
            <span>تحديث</span>
          </button>

          <ThemeToggle />

          <form action={adminLogoutAction}>
            <button
              type="submit"
              title="تسجيل الخروج"
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3.5 text-xs font-semibold text-(--ink-secondary) transition-colors hover:border-(--danger-border) hover:text-(--danger-ink)"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>خروج</span>
            </button>
          </form>
        </div>
      </header>
    </div>
  );
}
