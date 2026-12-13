"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { ServiceIcon } from "@/components/shared/service-icon";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { TierKey } from "@/db/schema";
import type { CatalogPlan } from "../types";

interface PlanCardProps {
  plan: CatalogPlan;
  selectedTierKey: TierKey;
  onSelectTier: (slug: string, tierKey: TierKey) => void;
  onOpenDetails: (slug: string) => void;
}

export function PlanCard({
  plan,
  selectedTierKey,
  onSelectTier,
  onOpenDetails,
}: PlanCardProps) {
  const activeTier =
    plan.tiers.find((tier) => tier.tierKey === selectedTierKey) ??
    plan.tiers[0];
  const isAi = plan.track === "ai";
  const hasMultipleTiers = plan.tiers.length > 1;

  if (!activeTier) {
    return null;
  }

  return (
    <article
      data-slug={plan.slug}
      className="qisma-glass-card qisma-glass-card-hover flex flex-col gap-4 rounded-(--qisma-radius-lg) p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <ServiceIcon iconKey={plan.iconKey} />
          <div className="min-w-0">
            <h3
              dir="ltr"
              className={cn(
                "m-0 font-[family-name:var(--font-num)] leading-[1.25] font-bold text-(--ink-primary) [unicode-bidi:isolate] text-right",
                isAi ? "text-[0.98rem] whitespace-nowrap" : "text-[1.0625rem]"
              )}
            >
              {plan.name}
            </h3>
            <p className="mt-0.5 mb-0 text-[0.8125rem] font-normal text-(--ink-muted)">
              {plan.subtitle}
            </p>
          </div>
        </div>

        {plan.displayBadge && (
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full text-xs whitespace-nowrap",
              isAi
                ? "border border-(--track-badge-border) bg-(--track-badge-bg) px-[9px] py-1 text-[0.72rem] font-semibold text-(--track-badge-ink)"
                : "border border-(--mint-border) bg-(--mint-soft) px-2.5 py-1 text-[0.75rem] font-bold text-(--mint-ink)"
            )}
          >
            {plan.displayBadge}
          </span>
        )}
      </div>

      {hasMultipleTiers && (
        <div
          role="group"
          aria-label={`اختر المدة لـ ${plan.name}`}
          className="grid grid-flow-col auto-cols-fr gap-1 rounded-full border border-(--border-subtle) bg-(--surface-rail) p-1"
        >
          {plan.tiers.map((tier) => {
            const isPressed = tier.tierKey === activeTier.tierKey;
            return (
              <button
                key={tier.id}
                type="button"
                aria-pressed={isPressed}
                onClick={() => onSelectTier(plan.slug, tier.tierKey)}
                className={cn(
                  "inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full px-2 text-[0.8125rem] transition-[background-color,color,box-shadow] duration-180 ease-(--ease-out)",
                  isPressed
                    ? "bg-(--surface-pill-active) font-bold text-(--ink-primary) shadow-[0_1px_4px_rgba(15,23,42,0.10)]"
                    : "font-medium text-(--ink-muted) hover:text-(--ink-primary)"
                )}
              >
                {tier.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-baseline gap-2">
          <div className="inline-flex items-baseline gap-[5px]">
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] text-[1.85rem] leading-[1.08] font-bold text-(--ink-primary) tabular-nums [unicode-bidi:isolate]"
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

          {plan.officialMonthlyPriceEgp !== null && (
            <span className="ms-auto inline-flex items-baseline gap-1 text-[0.8125rem] text-(--ink-faint)">
              <span>بدلاً من</span>
              <span className="font-[family-name:var(--font-num)] line-through tabular-nums">
                {formatEgp(plan.officialMonthlyPriceEgp)} ج.م
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-[7px] rounded-[10px] bg-(--surface-subtle) px-2.5 py-[7px] text-[0.8rem] font-medium text-(--ink-secondary)">
          <Check
            className="size-3.5 shrink-0 text-(--accent-bright)"
            strokeWidth={2.4}
            aria-hidden="true"
          />
          <span>دعوة رسمية على إيميلك الشخصي</span>
        </div>
      </div>

      <div className="mt-auto flex items-center gap-2">
        <Link
          href={`/checkout?plan=${encodeURIComponent(plan.slug)}&tier=${encodeURIComponent(activeTier.tierKey)}`}
          className="qisma-btn-primary flex-1 no-underline"
        >
          <span>اشترك الآن</span>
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
