import * as React from "react";
import { connection } from "next/server";
import { FloatingNav } from "@/components/shared/floating-nav";
import { MobileDock } from "@/components/shared/mobile-dock";
import { SiteFooter } from "@/components/shared/site-footer";
import {
  AuthNavFallback,
  AuthNavSlot,
} from "@/features/auth/components/auth-nav-slot";
import { MarketplaceHome } from "@/features/catalog/components/marketplace-home";
import { getCatalogSummary } from "@/features/catalog/queries";
import { getPlanAvailabilityMap } from "@/features/owner-listings/queries";

async function HomeMarketplaceLoader() {
  await connection();
  const [summary, availability] = await Promise.all([
    getCatalogSummary(),
    getPlanAvailabilityMap().catch(() => ({} as Record<string, { activeGroupsCount: number; openSeatsCount: number }>)),
  ]);

  const enrichedSummary = {
    ...summary,
    plans: summary.plans.map((plan) => ({
      ...plan,
      activeGroupsCount: availability[plan.id]?.activeGroupsCount ?? 0,
      openSeatsCount: availability[plan.id]?.openSeatsCount ?? 0,
    })),
  };

  return <MarketplaceHome catalog={enrichedSummary} />;
}

export default function HomePage() {
  return (
    <div id="top" className="flex min-h-dvh flex-col">
      <FloatingNav
        activeRoute="home"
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
            <div className="qisma-glass-card h-44 animate-pulse rounded-(--qisma-radius-lg)" />
          }
        >
          <HomeMarketplaceLoader />
        </React.Suspense>

        <SiteFooter />
      </main>

      <MobileDock activeRoute="home" />
    </div>
  );
}
