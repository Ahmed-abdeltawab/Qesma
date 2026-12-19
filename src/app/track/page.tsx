import * as React from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { FloatingNav } from "@/components/shared/floating-nav";
import { MobileDock } from "@/components/shared/mobile-dock";
import { SiteFooter } from "@/components/shared/site-footer";
import {
  AuthNavFallback,
  AuthNavSlot,
} from "@/features/auth/components/auth-nav-slot";
import { TrackingLookupView } from "@/features/tracking/components/tracking-lookup-view";
import { TrackingLookupSkeleton } from "@/features/tracking/components/tracking-skeleton";
import { getPublicSupportWhatsappNumber } from "@/features/tracking/queries";

export const metadata: Metadata = {
  title: "تتبع طلبي",
  description:
    "تتبّع حالة طلبك واشتراكاتك في قِسمة باستخدام رقم الطلب ورقم الواتساب.",
};

async function TrackLookupLoader() {
  await connection();
  const supportWhatsappNumber = getPublicSupportWhatsappNumber();

  return <TrackingLookupView supportWhatsappNumber={supportWhatsappNumber} />;
}

export default function TrackLookupPage() {
  return (
    <>
      <FloatingNav
        activeRoute="track"
        authSlot={
          <React.Suspense fallback={<AuthNavFallback />}>
            <AuthNavSlot />
          </React.Suspense>
        }
      />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-16">
        <React.Suspense fallback={<TrackingLookupSkeleton />}>
          <TrackLookupLoader />
        </React.Suspense>
        <SiteFooter />
      </main>

      <MobileDock activeRoute="track" />
    </>
  );
}
