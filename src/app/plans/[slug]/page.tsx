import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { FloatingNav } from "@/components/shared/floating-nav";
import { MobileDock } from "@/components/shared/mobile-dock";
import { SiteFooter } from "@/components/shared/site-footer";
import {
  AuthNavFallback,
  AuthNavSlot,
} from "@/features/auth/components/auth-nav-slot";
import { PlanGroupsView } from "@/features/catalog/components/plan-groups-view";
import { getCatalogPlanBySlug } from "@/features/catalog/queries";
import { getPublicListingsForPlan } from "@/features/owner-listings/queries";

interface PlanDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PlanDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const plan = await getCatalogPlanBySlug(slug);
  if (!plan) {
    return { title: "باقة غير متاحة" };
  }
  return {
    title: plan.name,
    description: `انضم لمجموعة ${plan.name} بدعوة رسمية على إيميلك الشخصي بدون كلمة مرور.`,
  };
}

async function PlanDetailLoader({ params }: PlanDetailPageProps) {
  await connection();
  const { slug } = await params;
  const plan = await getCatalogPlanBySlug(slug);
  if (!plan) {
    notFound();
  }

  const ownerListings = await getPublicListingsForPlan(plan.id).catch(() => []);
  return <PlanGroupsView plan={plan} ownerListings={ownerListings} />;
}

export default function PlanDetailPage({ params }: PlanDetailPageProps) {
  return (
    <div id="top" className="flex min-h-dvh flex-col">
      <FloatingNav
        activeRoute="plans"
        authSlot={
          <React.Suspense fallback={<AuthNavFallback />}>
            <AuthNavSlot />
          </React.Suspense>
        }
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[920px] flex-1 px-4 pt-5 pb-28 md:px-6 md:pt-7 md:pb-14"
      >
        <React.Suspense
          fallback={
            <div className="qisma-glass-card h-64 animate-pulse rounded-(--qisma-radius-lg)" />
          }
        >
          <PlanDetailLoader params={params} />
        </React.Suspense>

        <SiteFooter />
      </main>

      <MobileDock activeRoute="plans" />
    </div>
  );
}
