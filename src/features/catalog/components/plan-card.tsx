"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { ServiceIcon } from "@/components/shared/service-icon";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { PLAN_CATEGORY_META } from "../categories";
import type { CatalogPlan } from "../types";

interface PlanCardProps {
  plan: CatalogPlan;
  isFeatured?: boolean;
}

export function PlanCard({ plan, isFeatured = false }: PlanCardProps) {
  const activeTier =
    plan.tiers.find((tier) => tier.tierKey === plan.defaultTierKey) ??
    plan.tiers[0];

  if (!activeTier) {
    return null;
  }

  const hasComparison =
    plan.officialMonthlyPriceEgp !== null &&
    plan.officialMonthlyPriceEgp > activeTier.priceEgp;

  const openSeatsCount = plan.openSeatsCount ?? 0;
  const activeGroupsCount = plan.activeGroupsCount ?? 0;
  const categoryMeta = PLAN_CATEGORY_META[plan.category];

  return (
    <Link
      href={`/plans/${encodeURIComponent(plan.slug)}`}
      data-slug={plan.slug}
      className={cn(
        "qisma-glass-card-hover group flex h-full flex-col gap-3.5 rounded-(--qisma-radius-lg) p-4 no-underline md:p-5",
        isFeatured ? "qisma-glass-featured" : "qisma-glass-card"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <ServiceIcon iconKey={plan.iconKey} className="size-11 shrink-0" />
          <div className="min-w-0">
            <h3
              dir="ltr"
              className="m-0 truncate text-right font-[family-name:var(--font-num)] text-[0.98rem] leading-tight font-bold text-(--ink-primary) [unicode-bidi:isolate]"
            >
              {plan.name}
            </h3>
            <p className="mt-0.5 mb-0 truncate text-xs font-medium text-(--ink-muted)">
              {categoryMeta.label}
            </p>
          </div>
        </div>

        {plan.savingsPercent !== null && plan.savingsPercent > 0 && (
          <span className="inline-flex shrink-0 items-center rounded-full border border-(--mint-border) bg-(--mint-soft) px-2 py-0.5 font-[family-name:var(--font-num)] text-[0.72rem] font-bold whitespace-nowrap text-(--mint-ink) tabular-nums">
            -{plan.savingsPercent}%
          </span>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-2 pt-0.5">
        <div className="inline-flex items-baseline gap-1">
          <span
            dir="ltr"
            className="font-[family-name:var(--font-num)] text-[1.65rem] leading-none font-bold text-(--ink-primary) tabular-nums [unicode-bidi:isolate]"
          >
            {formatEgp(activeTier.priceEgp)}
          </span>
          <span className="text-xs font-semibold text-(--ink-secondary)">
            ج.م
          </span>
          <span className="text-xs text-(--ink-muted)">/ شهر</span>
        </div>

        {hasComparison && plan.officialMonthlyPriceEgp !== null && (
          <span className="font-[family-name:var(--font-num)] text-xs font-medium text-(--ink-faint) line-through tabular-nums">
            {formatEgp(plan.officialMonthlyPriceEgp)} ج.م
          </span>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-(--border-subtle) pt-3">
        {openSeatsCount > 0 ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-(--mint-ink)">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-(--accent-bright)"
            />
            <span>
              {openSeatsCount} {openSeatsCount === 1 ? "مقعد" : "مقاعد"} ·{" "}
              {activeGroupsCount}{" "}
              {activeGroupsCount === 1 ? "مجموعة" : "مجموعات"}
            </span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-(--ink-muted)">
            <ShieldCheck
              className="size-3.5 shrink-0 text-(--qisma-accent)"
              aria-hidden="true"
            />
            <span>دعوة رسمية</span>
          </span>
        )}

        <span className="inline-flex items-center gap-1 text-xs font-bold text-(--ink-primary) transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:text-(--qisma-accent)">
          <span>اختر</span>
          <ArrowLeft className="size-3.5" strokeWidth={2.3} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
