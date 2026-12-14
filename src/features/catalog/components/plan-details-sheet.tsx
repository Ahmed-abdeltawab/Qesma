"use client";

import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { ResponsiveGlassSheet } from "@/components/shared/responsive-glass-sheet";
import { ServiceIcon } from "@/components/shared/service-icon";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { TierKey } from "@/db/schema";
import type { CatalogPlan } from "../types";

interface PlanDetailsSheetProps {
  plan: CatalogPlan | null;
  selectedTierKey: TierKey | null;
  onSelectTier: (slug: string, tierKey: TierKey) => void;
  onClose: () => void;
}

export function PlanDetailsSheet({
  plan,
  selectedTierKey,
  onSelectTier,
  onClose,
}: PlanDetailsSheetProps) {
  const activeTier = plan
    ? (plan.tiers.find((tier) => tier.tierKey === selectedTierKey) ??
      plan.tiers[0])
    : null;

  const hasMultipleTiers = Boolean(plan && plan.tiers.length > 1);
  const subtitleWithBadge = plan
    ? plan.displayBadge
      ? `${plan.subtitle} · ${plan.displayBadge}`
      : plan.subtitle
    : "";

  const hasMonthlyComparison = Boolean(
    plan &&
      activeTier &&
      activeTier.tierKey === "monthly" &&
      plan.officialMonthlyPriceEgp !== null &&
      plan.officialMonthlyPriceEgp > activeTier.priceEgp
  );

  const savedEgp =
    hasMonthlyComparison && plan && activeTier
      ? (plan.officialMonthlyPriceEgp ?? 0) - activeTier.priceEgp
      : null;

  return (
    <ResponsiveGlassSheet
      open={Boolean(plan && activeTier)}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title={plan ? plan.name : "تفاصيل الباقة"}
      description={subtitleWithBadge}
      headerContent={
        plan ? (
          <div className="flex min-w-0 items-center gap-3">
            <ServiceIcon iconKey={plan.iconKey} />
            <div className="min-w-0">
              <h2
                dir="ltr"
                className="m-0 truncate text-right font-[family-name:var(--font-num)] text-[1.15rem] leading-[1.25] font-bold text-(--ink-primary) [unicode-bidi:isolate]"
              >
                {plan.name}
              </h2>
              <p className="mt-0.5 mb-0 text-[0.8125rem] font-normal text-(--ink-muted)">
                {subtitleWithBadge}
              </p>
            </div>
          </div>
        ) : undefined
      }
    >
      {plan && activeTier && (
        <div>
          {hasMultipleTiers && (
            <div
              role="group"
              aria-label="اختر المدة"
              className="mt-3 grid grid-flow-col auto-cols-fr gap-1 rounded-full border border-(--border-subtle) bg-(--surface-rail) p-1"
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
                      "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-2 text-[0.8125rem] transition-[background-color,color,box-shadow] duration-180 ease-(--ease-out)",
                      isPressed
                        ? "bg-(--surface-pill-active) font-bold text-(--ink-primary) shadow-[0_1px_4px_rgba(7,38,34,0.1)]"
                        : "font-medium text-(--ink-muted) hover:text-(--ink-primary)"
                    )}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          )}

          {plan.guarantees.length > 0 && (
            <ul className="my-4 flex list-none flex-col gap-2.5 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) px-4 py-3.5">
              {plan.guarantees.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-[0.875rem] font-medium text-(--ink-secondary)"
                >
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-(--qisma-accent)"
                    strokeWidth={2.4}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          {hasMonthlyComparison &&
            plan.officialMonthlyPriceEgp !== null &&
            savedEgp !== null &&
            savedEgp > 0 && (
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-(--ink-muted)">
                <span>
                  بدلاً من{" "}
                  <span className="font-[family-name:var(--font-num)] line-through tabular-nums">
                    {formatEgp(plan.officialMonthlyPriceEgp)} ج.م
                  </span>
                </span>
                <span className="rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-0.5 font-[family-name:var(--font-num)] font-bold text-(--mint-ink) tabular-nums">
                  وفّر {formatEgp(savedEgp)} ج.م
                </span>
              </div>
            )}

          <div className="mb-4 flex items-center justify-between border-t border-(--border-subtle) py-3">
            <span className="text-[0.875rem] font-medium text-(--ink-secondary)">
              الإجمالي المطلوب
            </span>
            <div className="inline-flex items-baseline gap-[5px]">
              <span
                dir="ltr"
                className="font-[family-name:var(--font-num)] text-[1.9rem] leading-[1.08] font-bold text-(--ink-primary) tabular-nums [unicode-bidi:isolate]"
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
          </div>

          <Link
            href={`/checkout?plan=${encodeURIComponent(plan.slug)}&tier=${encodeURIComponent(activeTier.tierKey)}`}
            onClick={onClose}
            className="qisma-btn-primary w-full no-underline"
          >
            <span>المتابعة لإدخال الإيميل والدفع</span>
            <ArrowLeft className="size-4" strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>
      )}
    </ResponsiveGlassSheet>
  );
}
