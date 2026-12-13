"use client";

import { Check, Loader2 } from "lucide-react";
import { ServiceIcon } from "@/components/shared/service-icon";
import type { TierKey } from "@/db/schema";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { CheckoutPlanOption, CheckoutTierOption } from "../types";

interface OrderSummaryCardProps {
  plans: CheckoutPlanOption[];
  activePlan: CheckoutPlanOption;
  activeTier: CheckoutTierOption;
  isSubmitting: boolean;
  onPlanChange: (planSlug: string) => void;
  onTierChange: (tierKey: TierKey) => void;
}

export function OrderSummaryCard({
  plans,
  activePlan,
  activeTier,
  isSubmitting,
  onPlanChange,
  onTierChange,
}: OrderSummaryCardProps) {
  const isAi = activePlan.track === "ai";
  const hasMultipleTiers = activePlan.tiers.length > 1;
  const isMonthlyComparison =
    activeTier.tierKey === "monthly" &&
    activePlan.officialMonthlyPriceEgp !== null &&
    activePlan.officialMonthlyPriceEgp > activeTier.priceEgp;
  const savedAmount = isMonthlyComparison
    ? (activePlan.officialMonthlyPriceEgp ?? 0) - activeTier.priceEgp
    : null;

  return (
    <aside
      aria-label="ملخص الطلب"
      className="order-first lg:sticky lg:top-24 lg:order-none"
    >
      <div className="qisma-glass-card rounded-(--qisma-radius-lg) p-5 md:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <ServiceIcon iconKey={activePlan.iconKey} />
            <div className="min-w-0">
              <h2
                dir="ltr"
                className="m-0 text-right font-[family-name:var(--font-num)] text-[1.08rem] leading-[1.25] font-bold text-(--ink-primary) [unicode-bidi:isolate]"
              >
                {activePlan.name}
              </h2>
              <p className="mt-0.5 mb-0 text-[0.8125rem] text-(--ink-muted)">
                {activePlan.subtitle}
              </p>
            </div>
          </div>

          {activePlan.displayBadge && (
            <span
              className={cn(
                "inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs whitespace-nowrap",
                isAi
                  ? "border border-(--track-badge-border) bg-(--track-badge-bg) font-semibold text-(--track-badge-ink)"
                  : "border border-(--mint-border) bg-(--mint-soft) font-bold text-(--mint-ink)"
              )}
            >
              {activePlan.displayBadge}
            </span>
          )}
        </div>

        {/* Quick Plan & Tier Switcher */}
        <div className="mb-4 flex flex-col gap-3 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-3">
          <div>
            <label
              htmlFor="planSelect"
              className="block text-[0.78rem] font-semibold text-(--ink-muted)"
            >
              الباقة المختارة (تغيير سريع)
            </label>
            <select
              id="planSelect"
              value={activePlan.slug}
              onChange={(e) => onPlanChange(e.target.value)}
              disabled={isSubmitting}
              className="mt-1.5 min-h-11 w-full cursor-pointer rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-pill-active) px-3.5 text-sm font-semibold text-(--ink-primary) transition-colors duration-180 ease-(--ease-out) hover:border-(--border-strong) disabled:opacity-60"
            >
              {plans.map((plan) => (
                <option key={plan.id} value={plan.slug}>
                  {plan.name} — {plan.subtitle}
                </option>
              ))}
            </select>
          </div>

          {hasMultipleTiers && (
            <div>
              <span className="mb-1.5 block text-[0.78rem] font-semibold text-(--ink-muted)">
                مدة الاشتراك
              </span>
              <div
                role="group"
                aria-label="تغيير المدة"
                className="grid grid-flow-col auto-cols-fr gap-1 rounded-full border border-(--border-subtle) bg-(--surface-rail) p-1"
              >
                {activePlan.tiers.map((tier) => {
                  const isPressed = tier.tierKey === activeTier.tierKey;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      aria-pressed={isPressed}
                      disabled={isSubmitting}
                      onClick={() => onTierChange(tier.tierKey)}
                      className={cn(
                        "inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-full px-2 text-[0.8125rem] transition-[background-color,color,box-shadow] duration-180 ease-(--ease-out)",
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
            </div>
          )}
        </div>

        <div className="mb-4 flex flex-col gap-2.5 border-y border-(--border-subtle) py-3">
          <div className="flex items-center justify-between gap-2 text-sm text-(--ink-secondary)">
            <span>المدة</span>
            <span className="font-[family-name:var(--font-num)] font-semibold text-(--ink-primary) tabular-nums">
              {activeTier.label}
            </span>
          </div>

          {isMonthlyComparison &&
            activePlan.officialMonthlyPriceEgp !== null &&
            savedAmount !== null &&
            savedAmount > 0 && (
              <>
                <div className="flex items-center justify-between gap-2 text-sm text-(--ink-secondary)">
                  <span>السعر الرسمي الشهري</span>
                  <span className="font-[family-name:var(--font-num)] font-semibold text-(--ink-faint) line-through tabular-nums">
                    {formatEgp(activePlan.officialMonthlyPriceEgp)} ج.م
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-sm text-(--ink-secondary)">
                  <span>التوفير عبر قِسمة</span>
                  <span className="font-[family-name:var(--font-num)] font-bold text-(--qisma-accent) tabular-nums">
                    {formatEgp(savedAmount)} ج.م
                    {activePlan.displayBadge
                      ? ` (${activePlan.displayBadge})`
                      : ""}
                  </span>
                </div>
              </>
            )}

          <div className="flex items-center justify-between gap-2 text-sm text-(--ink-secondary)">
            <span>رسوم التحقق والتفعيل</span>
            <span className="font-[family-name:var(--font-num)] font-bold text-(--qisma-accent) tabular-nums">
              مجاناً (0 ج.م)
            </span>
          </div>
        </div>

        <div className="mb-4 flex items-baseline justify-between gap-2">
          <span className="text-[0.9375rem] font-semibold text-(--ink-primary)">
            الإجمالي المطلوب
          </span>
          <div className="inline-flex items-baseline gap-[5px]">
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] text-[1.95rem] leading-[1.05] font-bold text-(--ink-primary) tabular-nums [unicode-bidi:isolate]"
            >
              {formatEgp(activeTier.priceEgp)}
            </span>
            <span className="text-sm font-semibold text-(--ink-secondary)">
              ج.م
            </span>
            <span className="text-[0.8125rem] text-(--ink-muted)">
              {activeTier.periodText}
            </span>
          </div>
        </div>

        {activePlan.guarantees.length > 0 && (
          <ul className="m-0 mb-4 flex list-none flex-col gap-2 p-0">
            {activePlan.guarantees.map((guarantee) => (
              <li
                key={guarantee}
                className="flex items-start gap-2 text-[0.825rem] font-medium text-(--ink-secondary)"
              >
                <Check
                  className="mt-0.5 size-[15px] shrink-0 text-(--accent-bright)"
                  strokeWidth={2.4}
                  aria-hidden="true"
                />
                <span>{guarantee}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="hidden lg:block">
          <button
            type="submit"
            disabled={isSubmitting}
            className="qisma-btn-primary min-h-[50px] w-full text-[0.95rem] font-bold disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>جاري إرسال الطلب...</span>
              </>
            ) : (
              <span>تأكيد الطلب وإرسال الإيصال</span>
            )}
          </button>
          <p className="mt-2.5 mb-0 text-center text-[0.78rem] text-(--ink-muted)">
            مراجعة الإيصال وإرسال الدعوة خلال 15–30 دقيقة
          </p>
        </div>
      </div>
    </aside>
  );
}
