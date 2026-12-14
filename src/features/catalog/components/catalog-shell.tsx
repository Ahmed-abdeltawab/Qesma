"use client";

import * as React from "react";
import { toast } from "sonner";
import { FloatingNav } from "@/components/shared/floating-nav";
import { MobileDock } from "@/components/shared/mobile-dock";
import { ResponsiveGlassSheet } from "@/components/shared/responsive-glass-sheet";
import { OwnerBanner } from "./owner-banner";

type UtilitySheetMode = "owner" | "track" | null;

interface CatalogShellProps {
  hero: React.ReactNode;
  catalog: React.ReactNode;
  trustStrip: React.ReactNode;
  footer: React.ReactNode;
  authSlot?: React.ReactNode;
}

export function CatalogShell({
  hero,
  catalog,
  trustStrip,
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
    <>
      <FloatingNav
        onOpenTrack={() => setUtilitySheet("track")}
        onOpenOwner={() => setUtilitySheet("owner")}
        authSlot={authSlot}
      />

      <main
        id="top"
        className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-16"
      >
        {hero}
        {catalog}
        {trustStrip}
        <OwnerBanner onOpenOwner={() => setUtilitySheet("owner")} />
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
              placeholder="مثال: YouTube Premium Family"
              required
              className="min-h-[46px] w-full rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-subtle) px-3.5 text-[0.9375rem] text-(--ink-primary)"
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
              className="min-h-[46px] w-full rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-subtle) px-3.5 text-[0.9375rem] text-(--ink-primary)"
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
              placeholder="010XXXXXXXX"
              required
              className="min-h-[46px] w-full rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-subtle) px-3.5 text-[0.9375rem] text-(--ink-primary)"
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
              placeholder="QSM-1042 أو 010XXXXXXXX"
              required
              className="min-h-[46px] w-full rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-subtle) px-3.5 text-[0.9375rem] text-(--ink-primary)"
            />
          </div>

          <button type="submit" className="qisma-btn-primary mt-2 w-full">
            <span>عرض حالة الطلب</span>
          </button>
        </form>
      </ResponsiveGlassSheet>
    </>
  );
}
