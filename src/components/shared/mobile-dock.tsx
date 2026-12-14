"use client";

import Link from "next/link";
import { Clock3, Home, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileDockProps {
  onOpenOwner?: () => void;
  activeRoute?: "home" | "track";
}

export function MobileDock({
  onOpenOwner,
  activeRoute = "home",
}: MobileDockProps) {
  const itemBase =
    "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full text-[0.72rem] transition-[background-color,color,border-color] duration-180 ease-(--ease-out)";
  const activeClasses =
    "border border-(--mint-border) bg-(--mint-soft) font-bold text-(--mint-ink)";
  const inactiveClasses =
    "font-medium text-(--ink-muted) hover:text-(--ink-primary)";

  return (
    <nav
      aria-label="شريط التنقل السفلي"
      className="fixed inset-x-4 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] z-40 grid grid-cols-3 gap-1 rounded-full border border-(--glass-card-border) bg-(--glass-nav-scrolled-bg) p-[5px] shadow-[var(--glass-card-specular),var(--glass-nav-shadow-scrolled)] backdrop-blur-xl backdrop-saturate-180 md:hidden"
    >
      <Link
        href={activeRoute === "home" ? "#top" : "/"}
        aria-current={activeRoute === "home" ? "page" : undefined}
        className={cn(
          itemBase,
          activeRoute === "home" ? activeClasses : inactiveClasses
        )}
      >
        <Home className="size-[19px]" aria-hidden="true" />
        <span>الرئيسية</span>
      </Link>

      <Link
        href="/track"
        aria-current={activeRoute === "track" ? "page" : undefined}
        className={cn(
          itemBase,
          activeRoute === "track" ? activeClasses : inactiveClasses
        )}
      >
        <Clock3 className="size-[19px]" aria-hidden="true" />
        <span>تتبع طلبي</span>
      </Link>

      {onOpenOwner ? (
        <button
          type="button"
          onClick={onOpenOwner}
          className={cn(itemBase, "cursor-pointer", inactiveClasses)}
        >
          <Plus className="size-[19px]" aria-hidden="true" />
          <span>شارك باقتك</span>
        </button>
      ) : (
        <Link href="/#owner-banner" className={cn(itemBase, inactiveClasses)}>
          <Plus className="size-[19px]" aria-hidden="true" />
          <span>شارك باقتك</span>
        </Link>
      )}
    </nav>
  );
}
