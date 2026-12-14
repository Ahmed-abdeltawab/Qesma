"use client";

import { Clock3, Home, Plus } from "lucide-react";

interface MobileDockProps {
  onOpenTrack: () => void;
  onOpenOwner: () => void;
}

export function MobileDock({ onOpenTrack, onOpenOwner }: MobileDockProps) {
  return (
    <nav
      aria-label="شريط التنقل السفلي"
      className="fixed inset-x-4 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] z-40 grid grid-cols-3 gap-1 rounded-full border border-(--glass-card-border) bg-(--glass-nav-scrolled-bg) p-[5px] shadow-[var(--glass-card-specular),var(--glass-nav-shadow-scrolled)] backdrop-blur-xl backdrop-saturate-180 md:hidden"
    >
      <a
        href="#top"
        aria-current="page"
        className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full border border-(--mint-border) bg-(--mint-soft) text-[0.72rem] font-bold text-(--mint-ink) transition-[background-color,color,border-color] duration-180 ease-(--ease-out)"
      >
        <Home className="size-[19px]" aria-hidden="true" />
        <span>الرئيسية</span>
      </a>

      <button
        type="button"
        onClick={onOpenTrack}
        className="flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full text-[0.72rem] font-medium text-(--ink-muted) transition-[background-color,color] duration-180 ease-(--ease-out) hover:text-(--ink-primary)"
      >
        <Clock3 className="size-[19px]" aria-hidden="true" />
        <span>تتبع طلبي</span>
      </button>

      <button
        type="button"
        onClick={onOpenOwner}
        className="flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full text-[0.72rem] font-medium text-(--ink-muted) transition-[background-color,color] duration-180 ease-(--ease-out) hover:text-(--ink-primary)"
      >
        <Plus className="size-[19px]" aria-hidden="true" />
        <span>شارك باقتك</span>
      </button>
    </nav>
  );
}
