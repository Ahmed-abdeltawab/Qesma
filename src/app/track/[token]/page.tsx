import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { MessageCircle, Search, SearchX } from "lucide-react";
import { MobileDock } from "@/components/shared/mobile-dock";
import { SiteFooter } from "@/components/shared/site-footer";
import { getVerifiedSupabaseUser } from "@/features/auth/session";
import { OrderTrackingView } from "@/features/tracking/components/order-tracking-view";
import { TrackingNav } from "@/features/tracking/components/tracking-nav";
import { TrackingDetailSkeleton } from "@/features/tracking/components/tracking-skeleton";
import {
  getPublicSupportWhatsappNumber,
  getTrackedOrderForPage,
} from "@/features/tracking/queries";
import { buildForgotCodeWhatsAppUrl } from "@/features/tracking/status-meta";

export const metadata: Metadata = {
  title: "متابعة حالة الطلب",
  description: "متابعة حالة طلب الاشتراك في قِسمة لحظياً.",
  robots: {
    index: false,
    follow: false,
  },
};

interface TrackOrderPageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
}

async function OrderTrackingLoader({
  params,
  searchParams,
}: TrackOrderPageProps) {
  await connection();
  const [{ token }, resolvedSearchParams, authUser] = await Promise.all([
    params,
    searchParams,
    getVerifiedSupabaseUser().catch(() => null),
  ]);

  const viewer =
    authUser && authUser.email
      ? {
          id: authUser.id,
          email: authUser.email,
          emailConfirmed: Boolean(authUser.email_confirmed_at),
        }
      : null;

  const [pageData, supportWhatsappNumber] = await Promise.all([
    getTrackedOrderForPage(token, viewer),
    Promise.resolve(getPublicSupportWhatsappNumber()),
  ]);

  if (!pageData) {
    const whatsappUrl = buildForgotCodeWhatsAppUrl(supportWhatsappNumber);

    return (
      <section
        aria-labelledby="orderNotFoundHeading"
        className="qisma-glass-card mx-auto flex max-w-[540px] flex-col items-center gap-4 rounded-(--qisma-radius-lg) p-7 text-center md:p-8"
      >
        <span
          aria-hidden="true"
          className="inline-flex size-14 items-center justify-center rounded-2xl border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)"
        >
          <SearchX className="size-7" strokeWidth={1.8} />
        </span>

        <div className="space-y-1.5">
          <h1
            id="orderNotFoundHeading"
            className="m-0 text-xl font-bold text-(--ink-primary)"
          >
            لم نتمكن من العثور على هذا الطلب
          </h1>
          <p className="m-0 text-sm leading-relaxed text-(--ink-secondary)">
            تأكد من صحة رابط التتبع أو ابحث برقم الطلب ورقم الواتساب للوصول إلى
            تفاصيل اشتراكك.
          </p>
        </div>

        <div className="mt-1 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href="/track" className="qisma-btn-primary px-6">
            <Search className="size-4" aria-hidden="true" />
            <span>البحث برقم الطلب والواتساب</span>
          </Link>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-(--mint-border) bg-(--mint-soft) px-5 text-sm font-bold text-(--mint-ink) transition-colors hover:border-(--qisma-accent)"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            <span>تواصل عبر واتساب</span>
          </a>
        </div>
      </section>
    );
  }

  const submitted = getSingleParam(resolvedSearchParams.submitted);
  const nowIso = new Date().toISOString();

  return (
    <OrderTrackingView
      initialOrder={pageData.order}
      supportWhatsappNumber={supportWhatsappNumber}
      justSubmitted={submitted === "1"}
      initialNowIso={nowIso}
      confirmState={pageData.confirmState}
      confirmableOrderId={pageData.confirmableOrderId}
    />
  );
}

export default function TrackOrderPage({
  params,
  searchParams,
}: TrackOrderPageProps) {
  return (
    <>
      <TrackingNav activePage="detail" />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-16">
        <React.Suspense fallback={<TrackingDetailSkeleton />}>
          <OrderTrackingLoader params={params} searchParams={searchParams} />
        </React.Suspense>

        <SiteFooter />
      </main>

      <MobileDock activeRoute="track" />
    </>
  );
}
