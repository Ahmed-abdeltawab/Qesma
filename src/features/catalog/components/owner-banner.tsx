"use client";

import { ArrowLeft, Plus, Users } from "lucide-react";

interface OwnerBannerProps {
  onOpenOwner: () => void;
}

export function OwnerBanner({ onOpenOwner }: OwnerBannerProps) {
  return (
    <section
      id="owner-banner"
      aria-labelledby="ownerBannerHeading"
      className="qisma-glass-featured mt-12 flex flex-col items-start justify-between gap-5 rounded-(--qisma-radius-lg) p-6 md:mt-16 md:flex-row md:items-center md:p-7"
    >
      <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center">
        <div
          aria-hidden="true"
          className="relative inline-flex size-14 shrink-0 items-center justify-center rounded-2xl border border-(--mint-border) bg-(--mint-soft) text-(--mint-ink) shadow-[var(--icon-tile-shadow)]"
        >
          <Users className="size-6" strokeWidth={2} />
          <span className="absolute -end-1 -top-1 inline-flex size-5 items-center justify-center rounded-full bg-(--cta-bg) text-(--cta-ink) shadow-sm">
            <Plus className="size-3" strokeWidth={2.6} />
          </span>
        </div>

        <div className="min-w-0">
          <span className="inline-flex items-center rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-0.5 text-[0.72rem] font-bold text-(--mint-ink)">
            قريباً لأصحاب الباقات
          </span>
          <h2
            id="ownerBannerHeading"
            className="mt-1.5 mb-0 text-[1.125rem] font-bold text-(--ink-primary) md:text-xl"
          >
            معاك باقة عائلية فاضية؟ شاركها واكسب
          </h2>
          <p className="mt-1 mb-0 max-w-[56ch] text-[0.875rem] leading-relaxed text-(--ink-secondary)">
            سجّل المقاعد المتاحة في باقتك العائلية وهنتواصل معاك عبر واتساب فور
            فتح استقبال المُلاك على قِسمة.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenOwner}
        className="qisma-btn-primary min-h-12 w-full shrink-0 px-6 text-[0.9rem] font-bold sm:w-auto"
      >
        <span>سجّل مقاعدك</span>
        <ArrowLeft className="size-4" strokeWidth={2.2} aria-hidden="true" />
      </button>
    </section>
  );
}
