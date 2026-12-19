"use client";

import Link from "next/link";
import { ArrowLeft, Check, Sparkles } from "lucide-react";
import { ServiceIcon } from "@/components/shared/service-icon";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { CatalogPlan } from "../types";

interface PlanCardProps {
  plan: CatalogPlan;
  isFeatured?: boolean;
  onOpenDetails: (slug: string) => void;
}

export function PlanCard({
  plan,
  isFeatured = false,
  onOpenDetails,
}: PlanCardProps) {
  const activeTier =
    plan.tiers.find((tier) => tier.tierKey === plan.defaultTierKey) ??
    plan.tiers[0];

  if (!activeTier) {
    return null;
  }

  const hasMonthlyComparison =
    activeTier.tierKey === "monthly" &&
    plan.officialMonthlyPriceEgp !== null &&
    plan.officialMonthlyPriceEgp > activeTier.priceEgp;

  const savedEgp = hasMonthlyComparison
    ? (plan.officialMonthlyPriceEgp ?? 0) - activeTier.priceEgp
    : null;

  const topGuarantees = plan.guarantees.slice(0, 2);
  const badgeLabel = isFeatured ? "الأكثر طلباً" : plan.displayBadge;

  return (
    <article
      data-slug={plan.slug}
      className={cn(
        "qisma-glass-card-hover flex flex-col gap-4 rounded-(--qisma-radius-lg) p-5 md:p-6",
        isFeatured ? "qisma-glass-featured" : "qisma-glass-card"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <ServiceIcon iconKey={plan.iconKey} />
          <div className="min-w-0">
            <h3
              dir="ltr"
              className="m-0 truncate text-right font-[family-name:var(--font-num)] text-[1.0625rem] leading-[1.25] font-bold text-(--ink-primary) [unicode-bidi:isolate]"
            >
              {plan.name}
            </h3>
            <p className="mt-0.5 mb-0 truncate text-[0.8125rem] font-normal text-(--ink-muted)">
              {plan.subtitle}
            </p>
          </div>
        </div>

        {badgeLabel && (
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[0.75rem] font-bold whitespace-nowrap",
              isFeatured
                ? "border border-(--mint-border) bg-(--cta-bg) text-(--cta-ink)"
                : "border border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
            )}
          >
            {isFeatured && (
              <Sparkles className="size-3 shrink-0" aria-hidden="true" />
            )}
            <span>{badgeLabel}</span>
          </span>
        )}
      </div>

      {/* Price & Savings Hierarchy */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="inline-flex items-baseline gap-1.5">
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] text-[2rem] leading-none font-bold text-(--ink-primary) tabular-nums [unicode-bidi:isolate]"
            >
              {formatEgp(activeTier.priceEgp)}
            </span>
            <span className="text-[0.875rem] font-semibold text-(--ink-secondary)">
              ج.م
            </span>
            <span className="text-[0.8125rem] font-normal text-(--ink-muted)">
              {activeTier.periodText}
            </span>
          </div>

          {savedEgp !== null && savedEgp > 0 && (
            <span className="inline-flex items-center rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-0.5 font-[family-name:var(--font-num)] text-[0.75rem] font-bold text-(--mint-ink) tabular-nums">
              وفّر {formatEgp(savedEgp)} ج.م
            </span>
          )}
        </div>

        {hasMonthlyComparison && plan.officialMonthlyPriceEgp !== null && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-(--ink-muted)">
            <span>السعر الرسمي:</span>
            <span className="font-[family-name:var(--font-num)] line-through tabular-nums">
              {formatEgp(plan.officialMonthlyPriceEgp)} ج.م
            </span>
          </div>
        )}
      </div>

      {/* Plan-Specific Differentiating Highlights */}
      {topGuarantees.length > 0 && (
        <ul className="qisma-glass-recessed m-0 flex list-none flex-col gap-2 rounded-(--qisma-radius-sm) px-3.5 py-3">
          {topGuarantees.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2 text-[0.8125rem] leading-snug font-medium text-(--ink-secondary)"
            >
              <Check
                className="mt-0.5 size-3.5 shrink-0 text-(--qisma-accent)"
                strokeWidth={2.4}
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex items-center gap-2.5 pt-1">
        <Link
          href={`/checkout?plan=${encodeURIComponent(plan.slug)}&tier=${encodeURIComponent(activeTier.tierKey)}`}
          className="qisma-btn-primary flex-1 no-underline"
        >
          <span>اشترك الآن</span>
          <ArrowLeft className="size-4" strokeWidth={2.2} aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={() => onOpenDetails(plan.slug)}
          className="qisma-btn-ghost"
        >
          <span>التفاصيل</span>
        </button>
      </div>
    </article>
  );
}
