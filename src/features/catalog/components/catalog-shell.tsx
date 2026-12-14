"use client";

import * as React from "react";
import { toast } from "sonner";
import { FloatingNav } from "@/components/shared/floating-nav";
import { MobileDock } from "@/components/shared/mobile-dock";
import { ResponsiveGlassSheet } from "@/components/shared/responsive-glass-sheet";
import { ScrollReveal } from "@/components/shared/scroll-reveal";
import { OwnerBanner } from "./owner-banner";

type UtilitySheetMode = "owner" | "track" | null;

interface CatalogShellProps {
  hero: React.ReactNode;
  catalog: React.ReactNode;
  savingsCalculator?: React.ReactNode;
  howItWorks?: React.ReactNode;
  trustStrip: React.ReactNode;
  faq?: React.ReactNode;
  footer: React.ReactNode;
  authSlot?: React.ReactNode;
}

export function CatalogShell({
  hero,
  catalog,
  savingsCalculator,
  howItWorks,
  trustStrip,
  faq,
  footer,
  authSlot,
}: CatalogShellProps) {
  const [utilitySheet, setUtilitySheet] = React.useState<UtilitySheetMode>(null);

  const handleOwnerSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUtilitySheet(null);
    toast.success("تم تسجيل بيانات باقتك بنجاح (معاينة النموذج)");
  };

  const handleTrackSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUtilitySheet(null);
    toast.info("سيفتح رابط تتبع الطلب في المرحلة التالية (Feature #4)");
  };

  return (
    <div id="top" className="flex min-h-dvh flex-col">
      <FloatingNav
        onOpenTrack={() => setUtilitySheet("track")}
        onOpenOwner={() => setUtilitySheet("owner")}
        authSlot={authSlot}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-16"
      >
        {hero}
        {catalog}
        {savingsCalculator && <ScrollReveal>{savingsCalculator}</ScrollReveal>}
        {howItWorks && <ScrollReveal delayMs={60}>{howItWorks}</ScrollReveal>}
        <ScrollReveal delayMs={60}>{trustStrip}</ScrollReveal>
        {faq && <ScrollReveal delayMs={60}>{faq}</ScrollReveal>}
        <ScrollReveal delayMs={60}>
          <OwnerBanner onOpenOwner={() => setUtilitySheet("owner")} />
        </ScrollReveal>
        {footer}
      </main>

      <MobileDock
        onOpenTrack={() => setUtilitySheet("track")}
        onOpenOwner={() => setUtilitySheet("owner")}
      />

      <ResponsiveGlassSheet
        open={utilitySheet === "owner"}
        onOpenChange={(open) => {
          if (!open) setUtilitySheet(null);
        }}
        title="شارك باقتك واكسب"
        description="معاينة سريعة لنموذج انتظار المُلاك"
      >
        <form onSubmit={handleOwnerSubmit}>
          <div className="mb-3 flex flex-col gap-1.5">
            <label
              htmlFor="ownerService"
              className="text-[0.84rem] font-semibold text-(--ink-primary)"
            >
              اسم الباقة العائلية
            </label>
            <input
              id="ownerService"
              type="text"
              placeholder="مثال: YouTube Premium Family…"
              required
              className="qisma-input px-3.5"
            />
          </div>

          <div className="mb-3 flex flex-col gap-1.5">
            <label
              htmlFor="ownerSeats"
              className="text-[0.84rem] font-semibold text-(--ink-primary)"
            >
              عدد المقاعد الفاضية
            </label>
            <input
              id="ownerSeats"
              type="number"
              min={1}
              max={5}
              defaultValue={2}
              required
              className="qisma-input px-3.5"
            />
          </div>

          <div className="mb-3 flex flex-col gap-1.5">
            <label
              htmlFor="ownerPhone"
              className="text-[0.84rem] font-semibold text-(--ink-primary)"
            >
              رقم الواتساب
            </label>
            <input
              id="ownerPhone"
              type="tel"
              dir="ltr"
              inputMode="tel"
              spellCheck={false}
              placeholder="010XXXXXXXX"
              required
              className="qisma-input px-3.5"
            />
          </div>

          <button type="submit" className="qisma-btn-primary mt-2 w-full">
            <span>تسجيل المقاعد</span>
          </button>
        </form>
      </ResponsiveGlassSheet>

      <ResponsiveGlassSheet
        open={utilitySheet === "track"}
        onOpenChange={(open) => {
          if (!open) setUtilitySheet(null);
        }}
        title="تتبع طلبي"
        description="معاينة الدخول السريع لحالة الاشتراك"
      >
        <form onSubmit={handleTrackSubmit}>
          <div className="mb-3 flex flex-col gap-1.5">
            <label
              htmlFor="trackCode"
              className="text-[0.84rem] font-semibold text-(--ink-primary)"
            >
              رقم الطلب أو رقم الواتساب
            </label>
            <input
              id="trackCode"
              type="text"
              dir="ltr"
              spellCheck={false}
              placeholder="QSM-1042 أو 010XXXXXXXX"
              required
              className="qisma-input px-3.5"
            />
          </div>

          <button type="submit" className="qisma-btn-primary mt-2 w-full">
            <span>عرض حالة الطلب</span>
          </button>
        </form>
      </ResponsiveGlassSheet>
    </div>
  );
}
