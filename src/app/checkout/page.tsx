import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/shared/site-footer";
import { CheckoutExperience } from "@/features/orders/components/checkout-experience";
import { CheckoutNav } from "@/features/orders/components/checkout-nav";
import { CheckoutSkeleton } from "@/features/orders/components/checkout-skeleton";
import {
  getCheckoutPlans,
  getPublicPaymentConfig,
} from "@/features/orders/queries";

export const metadata: Metadata = {
  title: "إتمام الاشتراك والدفع المحلي",
  description:
    "أكمل اشتراكك في 3 خطوات بسيطة عبر إنستاباي أو فودافون كاش واستلم دعوتك الرسمية على إيميلك الشخصي بدون كلمة مرور.",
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

async function CheckoutLoader({
  searchParams,
}: {
  searchParams: CheckoutPageProps["searchParams"];
}) {
  const [resolvedParams, plans] = await Promise.all([
    searchParams,
    getCheckoutPlans(),
  ]);
  const paymentConfig = getPublicPaymentConfig();

  if (plans.length === 0) {
    return (
      <div className="qisma-glass-card mx-auto flex max-w-[540px] flex-col items-center gap-4 rounded-(--qisma-radius-lg) p-8 text-center">
        <h1 className="m-0 text-xl font-bold text-(--ink-primary)">
          لا توجد باقات متاحة حالياً
        </h1>
        <p className="m-0 text-sm text-(--ink-secondary)">
          نعمل على تحديث الباقات المتوفرة. يمكنك العودة للصفحة الرئيسية والمحاولة
          لاحقاً.
        </p>
        <Link href="/" className="qisma-btn-primary px-6">
          <span>العودة للباقات</span>
        </Link>
      </div>
    );
  }

  const requestedSlug = getSingleParam(resolvedParams.plan)?.trim();
  const requestedTier = getSingleParam(resolvedParams.tier)?.trim();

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

  return (
    <CheckoutExperience
      plans={plans}
      initialPlanSlug={initialPlan.slug}
      initialTierKey={initialTier.tierKey}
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
