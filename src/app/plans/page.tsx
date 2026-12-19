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
import { isPlanCategory } from "@/features/catalog/categories";
import { PlansMarketplace } from "@/features/catalog/components/plans-marketplace";
import { getCatalogPlans } from "@/features/catalog/queries";
import { getPlanAvailabilityMap } from "@/features/owner-listings/queries";

export const metadata: Metadata = {
  title: "الباقات العائلية",
  description:
    "تصفح أشهر الباقات العائلية حسب التصنيف وانضم لمجموعة مالك أو مقعد رسمي بالجنيه المصري.",
};

interface PlansPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
}

async function PlansLoader({ searchParams }: PlansPageProps) {
  await connection();
  const [resolvedParams, plans, availability] = await Promise.all([
    searchParams,
    getCatalogPlans(),
    getPlanAvailabilityMap().catch(() => ({} as Record<string, { activeGroupsCount: number; openSeatsCount: number }>)),
  ]);

  const rawCategory = getSingleParam(resolvedParams.category)?.trim();
  const initialCategory = isPlanCategory(rawCategory) ? rawCategory : "all";
  const initialQuery = getSingleParam(resolvedParams.q)?.trim() ?? "";

  const enrichedPlans = plans.map((plan) => ({
    ...plan,
    activeGroupsCount: availability[plan.id]?.activeGroupsCount ?? 0,
    openSeatsCount: availability[plan.id]?.openSeatsCount ?? 0,
  }));

  return (
    <PlansMarketplace
      plans={enrichedPlans}
      initialCategory={initialCategory}
      initialQuery={initialQuery}
    />
  );
}

export default function PlansPage({ searchParams }: PlansPageProps) {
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
        className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-5 pb-28 md:px-6 md:pt-7 md:pb-14"
      >
        <React.Suspense
          fallback={
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="qisma-glass-card h-40 animate-pulse rounded-(--qisma-radius-lg)"
                />
              ))}
            </div>
          }
        >
          <PlansLoader searchParams={searchParams} />
        </React.Suspense>

        <SiteFooter />
      </main>

      <MobileDock activeRoute="plans" />
    </div>
  );
}
