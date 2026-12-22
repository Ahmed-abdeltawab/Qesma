import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { SiteFooter } from "@/components/shared/site-footer";
import { requireAuthUser } from "@/features/auth/session";
import { CheckoutExperience } from "@/features/orders/components/checkout-experience";
import { CheckoutNav } from "@/features/orders/components/checkout-nav";
import { CheckoutSkeleton } from "@/features/orders/components/checkout-skeleton";
import {
  getCheckoutPlans,
  getPublicPaymentConfig,
} from "@/features/orders/queries";
import { getActiveOwnerListingForCheckout } from "@/features/owner-listings/queries";

export const metadata: Metadata = {
  title: "إتمام الاشتراك والدفع المحلي",
  description:
    "أكمل اشتراكك عبر إنستاباي أو فودافون كاش واستلم دعوتك الرسمية على إيميلك الشخصي بدون كلمة مرور.",
  robots: {
    index: false,
    follow: false,
  },
};

interface CheckoutPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
}

function buildCheckoutNextPath(
  params: Record<string, string | string[] | undefined>
): string {
  const qs = new URLSearchParams();
  for (const key of ["plan", "tier", "listing"] as const) {
    const val = getSingleParam(params[key])?.trim();
    if (val) {
      qs.set(key, val);
    }
  }
  const queryString = qs.toString();
  return queryString ? `/checkout?${queryString}` : "/checkout";
}

async function CheckoutLoader({
  searchParams,
}: {
  searchParams: CheckoutPageProps["searchParams"];
}) {
  await connection();
  const resolvedParams = await searchParams;
  const currentPath = buildCheckoutNextPath(resolvedParams);

  const [authUser, plans] = await Promise.all([
    requireAuthUser(currentPath),
    getCheckoutPlans(),
  ]);
  const paymentConfig = getPublicPaymentConfig();

  if (plans.length === 0) {
    return (
      <div className="qisma-glass-card mx-auto flex max-w-[540px] flex-col items-center gap-4 rounded-(--qisma-radius-lg) p-8 text-center">
        <h1 className="m-0 text-xl font-bold text-(--ink-primary)">
          لا توجد باقات متاحة حالياً
        </h1>
        <Link href="/plans" className="qisma-btn-primary px-6 no-underline">
          <span>العودة للباقات</span>
        </Link>
      </div>
    );
  }

  const requestedSlug = getSingleParam(resolvedParams.plan)?.trim();
  const requestedTier = getSingleParam(resolvedParams.tier)?.trim();
  const requestedListingId = getSingleParam(resolvedParams.listing)?.trim();

  const matchedPlan = requestedSlug
    ? plans.find((plan) => plan.slug === requestedSlug)
    : undefined;
  const requestedPlanUnavailable = Boolean(requestedSlug && !matchedPlan);

  const initialPlan = matchedPlan ?? plans[0];

  const initialTier =
    (requestedTier
      ? initialPlan.tiers.find((tier) => tier.tierKey === requestedTier)
      : undefined) ??
    initialPlan.tiers.find(
      (tier) => tier.tierKey === initialPlan.defaultTierKey
    ) ??
    initialPlan.tiers[0];

  const resolvedListing = requestedListingId
    ? await getActiveOwnerListingForCheckout(
        requestedListingId,
        initialPlan.id
      ).catch(() => null)
    : null;

  return (
    <CheckoutExperience
      plans={plans}
      initialPlanSlug={initialPlan.slug}
      initialTierKey={initialTier.tierKey}
      accountEmail={authUser.email}
      initialEmail={authUser.email}
      selectedListing={
        resolvedListing
          ? {
              id: resolvedListing.id,
              ownerFirstName: resolvedListing.ownerFirstName,
            }
          : null
      }
      requestedPlanUnavailable={requestedPlanUnavailable}
      paymentConfig={paymentConfig}
    />
  );
}

export default function CheckoutPage({ searchParams }: CheckoutPageProps) {
  return (
    <>
      <CheckoutNav />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-5 pb-[132px] md:px-6 lg:pt-8 lg:pb-16"
      >
        <React.Suspense fallback={<CheckoutSkeleton />}>
          <CheckoutLoader searchParams={searchParams} />
        </React.Suspense>

        <SiteFooter />
      </main>
    </>
  );
}
