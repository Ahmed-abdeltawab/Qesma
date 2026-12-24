import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { FloatingNav } from "@/components/shared/floating-nav";
import { MobileDock } from "@/components/shared/mobile-dock";
import { SiteFooter } from "@/components/shared/site-footer";
import {
  AuthNavFallback,
  AuthNavSlot,
} from "@/features/auth/components/auth-nav-slot";
import {
  ensureUserProfile,
  getVerifiedSupabaseUser,
  mapSupabaseUserToAuthUser,
} from "@/features/auth/session";
import { getCatalogPlans } from "@/features/catalog/queries";
import { SharePlanWizard } from "@/features/owner-listings/components/share-plan-wizard";
import { getOpenOwnerListingPlanMapForUser } from "@/features/owner-listings/queries";

export const metadata: Metadata = {
  title: "شارك باقتك واكسب",
  robots: {
    index: false,
    follow: false,
  },
};

interface SharePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
}

async function ShareLoader({ searchParams }: SharePageProps) {
  await connection();
  const [resolvedParams, user, plans] = await Promise.all([
    searchParams,
    getVerifiedSupabaseUser(),
    getCatalogPlans(),
  ]);

  const requestedPlan = getSingleParam(resolvedParams.plan)?.trim();
  const nextPath = requestedPlan
    ? `/share?plan=${encodeURIComponent(requestedPlan)}`
    : "/share";

  if (!user || !user.email) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  const authUser =
    (await ensureUserProfile(user).catch(() => null)) ??
    mapSupabaseUserToAuthUser(user);

  if (!authUser) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  const existingByPlanSlug = await getOpenOwnerListingPlanMapForUser(
    authUser.id
  ).catch(() => ({}));

  return (
    <SharePlanWizard
      user={authUser}
      plans={plans}
      initialPlanSlug={requestedPlan}
      existingByPlanSlug={existingByPlanSlug}
    />
  );
}

export default function SharePage({ searchParams }: SharePageProps) {
  return (
    <div id="top" className="flex min-h-dvh flex-col">
      <FloatingNav
        activeRoute="share"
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
            <div className="qisma-glass-card mx-auto h-72 max-w-[780px] animate-pulse rounded-(--qisma-radius-lg)" />
          }
        >
          <ShareLoader searchParams={searchParams} />
        </React.Suspense>

        <SiteFooter />
      </main>

      <MobileDock activeRoute="share" />
    </div>
  );
}
