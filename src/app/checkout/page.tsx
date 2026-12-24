import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AlertTriangle, ArrowLeft, Plus, Users } from "lucide-react";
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
    "أكمل اشتراكك في مجموعة مالك عبر إنستاباي أو فودافون كاش واستلم الدعوة على إيميلك الشخصي بدون كلمة مرور.",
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

function CheckoutGuardCard({
  title,
  description,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
  variant = "neutral",
}: {
  title: string;
  description: string;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  variant?: "neutral" | "warning";
}) {
  return (
    <section className="qisma-glass-featured mx-auto flex max-w-[540px] flex-col items-center gap-4 rounded-(--qisma-radius-lg) p-7 text-center md:p-9">
      <span
        aria-hidden="true"
        className={
          variant === "warning"
            ? "inline-flex size-14 items-center justify-center rounded-2xl border border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)"
            : "inline-flex size-14 items-center justify-center rounded-2xl border border-(--mint-border) bg-(--mint-soft) text-(--qisma-accent)"
        }
      >
        {variant === "warning" ? (
          <AlertTriangle className="size-7" strokeWidth={2} />
        ) : (
          <Users className="size-7" strokeWidth={2} />
        )}
      </span>

      <div className="space-y-1.5">
        <h1 className="m-0 text-xl font-bold text-(--ink-primary)">{title}</h1>
        <p className="m-0 text-sm leading-relaxed text-(--ink-secondary)">
          {description}
        </p>
      </div>

      <div className="mt-1 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
        <Link
          href={primaryHref}
          className="qisma-btn-primary min-h-11 px-6 text-sm font-bold no-underline"
        >
          <span>{primaryLabel}</span>
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
        {secondaryHref && secondaryLabel && (
          <Link
            href={secondaryHref}
            className="qisma-btn-ghost min-h-11 px-6 text-sm font-bold no-underline"
          >
            {secondaryHref.startsWith("/share") && (
              <Plus className="size-4" aria-hidden="true" />
            )}
            <span>{secondaryLabel}</span>
          </Link>
        )}
      </div>
    </section>
  );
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
      <CheckoutGuardCard
        title="لا توجد باقات متاحة حالياً"
        description="لم يتم تفعيل أي باقات في الوقت الحالي. يرجى المحاولة لاحقاً."
        primaryHref="/plans"
        primaryLabel="العودة للباقات"
      />
    );
  }

  const requestedSlug = getSingleParam(resolvedParams.plan)?.trim();
  const requestedTier = getSingleParam(resolvedParams.tier)?.trim();
  const requestedListingId = getSingleParam(resolvedParams.listing)?.trim();

  const matchedPlan = requestedSlug
    ? plans.find((plan) => plan.slug === requestedSlug)
    : undefined;

  if (!matchedPlan) {
    return (
      <CheckoutGuardCard
        title="اختر باقة ومجموعة متاحة أولاً"
        description="الاشتراك في قِسمة يتم عبر الانضمام لمجموعة مالك حقيقية تم التحقق منها. تصفح الباقات واختر مجموعة بها مقاعد متاحة."
        primaryHref="/plans"
        primaryLabel="تصفح الباقات المتاحة"
        secondaryHref="/share"
        secondaryLabel="شارك باقتك واكسب"
      />
    );
  }

  const initialTier =
    (requestedTier
      ? matchedPlan.tiers.find((tier) => tier.tierKey === requestedTier)
      : undefined) ??
    matchedPlan.tiers.find(
      (tier) => tier.tierKey === matchedPlan.defaultTierKey
    ) ??
    matchedPlan.tiers[0];

  if (!requestedListingId) {
    return (
      <CheckoutGuardCard
        title="اختر مجموعة مالك للانضمام"
        description={`لإتمام الاشتراك في ${matchedPlan.name}، يرجى اختيار إحدى مجموعات المُلاك المتاحة حالياً.`}
        primaryHref={`/plans/${encodeURIComponent(matchedPlan.slug)}`}
        primaryLabel="عرض المجموعات المتاحة"
        secondaryHref={`/share?plan=${encodeURIComponent(matchedPlan.slug)}`}
        secondaryLabel="شارك مقاعدك"
      />
    );
  }

  const resolvedListing = await getActiveOwnerListingForCheckout(
    requestedListingId,
    matchedPlan.id
  ).catch(() => null);

  if (!resolvedListing) {
    return (
      <CheckoutGuardCard
        variant="warning"
        title="هذه المجموعة لم تعد متاحة"
        description="اكتملت مقاعد هذه المجموعة أو تم إيقافها مؤقتاً. يمكنك اختيار مجموعة أخرى متاحة لنفس الباقة."
        primaryHref={`/plans/${encodeURIComponent(matchedPlan.slug)}`}
        primaryLabel="اختيار مجموعة أخرى"
        secondaryHref="/plans"
        secondaryLabel="تصفح كل الباقات"
      />
    );
  }

  if (resolvedListing.ownerUserId === authUser.id) {
    return (
      <CheckoutGuardCard
        variant="warning"
        title="لا يمكنك حجز مقعد في مجموعتك الخاصة"
        description="هذه المجموعة مملوكة لحسابك الحالي. يمكنك متابعة المقاعد وإدارتها من حسابك أو الانضمام لمجموعة مالك آخر."
        primaryHref="/account?tab=owner"
        primaryLabel="إدارة باقاتي كمُالك"
        secondaryHref={`/plans/${encodeURIComponent(matchedPlan.slug)}`}
        secondaryLabel="اختيار مجموعة أخرى"
      />
    );
  }

  return (
    <CheckoutExperience
      plan={matchedPlan}
      initialTierKey={initialTier.tierKey}
      accountEmail={authUser.email}
      initialEmail={authUser.email}
      selectedListing={{
        id: resolvedListing.id,
        ownerFirstName: resolvedListing.ownerFirstName,
      }}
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
