import type { Metadata } from "next";
import { MobileDock } from "@/components/shared/mobile-dock";
import { SiteFooter } from "@/components/shared/site-footer";
import { TrackingLookupView } from "@/features/tracking/components/tracking-lookup-view";
import { TrackingNav } from "@/features/tracking/components/tracking-nav";
import { getPublicSupportWhatsappNumber } from "@/features/tracking/queries";

export const metadata: Metadata = {
  title: "تتبع طلبي واشتراكاتي",
  description:
    "تتبّع حالة طلبك واشتراكاتك في قِسمة بسهولة باستخدام رقم الطلب ورقم الواتساب بدون تسجيل حساب.",
};

export default function TrackLookupPage() {
  const supportWhatsappNumber = getPublicSupportWhatsappNumber();

  return (
    <>
      <TrackingNav activePage="lookup" />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-16">
        <TrackingLookupView supportWhatsappNumber={supportWhatsappNumber} />
        <SiteFooter />
      </main>

      <MobileDock activeRoute="track" />
    </>
  );
}
