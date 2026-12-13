"use client";

import Image from "next/image";
import { ArrowLeft } from "lucide-react";

interface OwnerBannerProps {
  onOpenOwner: () => void;
}

export function OwnerBanner({ onOpenOwner }: OwnerBannerProps) {
  return (
    <section
      id="owner-banner"
      aria-labelledby="ownerBannerHeading"
      className="qisma-glass-card mt-6 flex flex-col items-start justify-between gap-4 rounded-(--qisma-radius-lg) p-5 md:flex-row md:items-center md:p-6"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-4">
        <div
          aria-hidden="true"
          style={
            {
              "--frame-inset": "4px",
              "--frame-inner-radius": "12px",
            } as React.CSSProperties
          }
          className="qisma-visual-frame h-[63px] w-[84px] shrink-0 rounded-2xl p-1 md:h-[84px] md:w-[112px] md:rounded-[18px] md:p-[5px]"
        >
          <Image
            src="/images/owner-banner-visual.png"
            alt=""
            width={1200}
            height={900}
            sizes="(min-width: 768px) 112px, 84px"
            className="h-full w-full rounded-xl object-cover object-center md:rounded-[13px]"
          />
        </div>

        <div className="min-w-0">
          <h2
            id="ownerBannerHeading"
            className="m-0 text-[1.0625rem] font-bold text-(--ink-primary)"
          >
            معاك باقة عائلية فاضية؟ شاركها واكسب
          </h2>
          <p className="mt-1 mb-0 text-[0.875rem] text-(--ink-secondary)">
            سجّل المقاعد المتاحة في باقتك وهنتواصل معاك فور فتح استقبال المُلاك.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenOwner}
        className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-full border border-(--mint-border) bg-(--mint-soft) px-[22px] text-[0.9rem] font-bold whitespace-nowrap text-(--mint-ink) transition-[transform,border-color] duration-160 ease-(--ease-out) hover:border-(--qisma-accent)"
      >
        <span>سجّل مقاعدك</span>
        <ArrowLeft className="size-4" strokeWidth={2.2} aria-hidden="true" />
      </button>
    </section>
  );
}
