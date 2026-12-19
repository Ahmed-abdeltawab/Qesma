"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Calculator, Check, RotateCcw, Sparkles } from "lucide-react";
import { ServiceIcon } from "@/components/shared/service-icon";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { CatalogPlan, CatalogTier } from "../types";

interface SavingsCalculatorProps {
  plans: CatalogPlan[];
}

interface EligibleSavingsPlan {
  plan: CatalogPlan;
  monthlyTier: CatalogTier;
  officialMonthlyEgp: number;
}

const DEFAULT_CALCULATOR_SLUGS = ["youtube-premium", "spotify-premium"];

export function SavingsCalculator({ plans }: SavingsCalculatorProps) {
  const eligiblePlans = React.useMemo<EligibleSavingsPlan[]>(() => {
    const items: EligibleSavingsPlan[] = [];
    for (const plan of plans) {
      const monthlyTier = plan.tiers.find((tier) => tier.tierKey === "monthly");
      if (
        monthlyTier &&
        plan.officialMonthlyPriceEgp !== null &&
        plan.officialMonthlyPriceEgp > monthlyTier.priceEgp
      ) {
        items.push({
          plan,
          monthlyTier,
          officialMonthlyEgp: plan.officialMonthlyPriceEgp,
        });
      }
    }
    return items;
  }, [plans]);

  const initialSlugs = React.useMemo(() => {
    const defaults = DEFAULT_CALCULATOR_SLUGS.filter((slug) =>
      eligiblePlans.some((item) => item.plan.slug === slug)
    );
    if (defaults.length > 0) return defaults;
    return eligiblePlans.slice(0, 2).map((item) => item.plan.slug);
  }, [eligiblePlans]);

  const [selectedSlugs, setSelectedSlugs] = React.useState<string[]>(
    () => initialSlugs
  );

  if (eligiblePlans.length === 0) {
    return null;
  }

  const activeSet = new Set(selectedSlugs);
  const selectedItems = eligiblePlans.filter((item) =>
    activeSet.has(item.plan.slug)
  );
  const allSelected = selectedItems.length === eligiblePlans.length;

  const officialMonthly = selectedItems.reduce(
    (sum, item) => sum + item.officialMonthlyEgp,
    0
  );
  const qismaMonthly = selectedItems.reduce(
    (sum, item) => sum + item.monthlyTier.priceEgp,
    0
  );
  const monthlySavings = Math.max(0, officialMonthly - qismaMonthly);
  const annualSavings = monthlySavings * 12;
  const savingsPct =
    officialMonthly > 0
      ? Math.round((monthlySavings / officialMonthly) * 100)
      : 0;

  const firstSelected = selectedItems[0] ?? null;

  const toggleSlug = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug)
        ? prev.filter((item) => item !== slug)
        : [...prev, slug]
    );
  };

  const handleToggleAllOrReset = () => {
    if (allSelected) {
      setSelectedSlugs(initialSlugs);
    } else {
      setSelectedSlugs(eligiblePlans.map((item) => item.plan.slug));
    }
  };

  return (
    <section
      id="savings-calculator"
      aria-labelledby="savingsCalculatorHeading"
      className="qisma-glass-featured mt-10 rounded-(--qisma-radius-lg) p-5 md:p-6"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(290px,0.75fr)] lg:items-center">
        {/* Start Column: Service Selection */}
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-(--mint-border) bg-(--mint-soft) px-3 py-1 text-xs font-bold text-(--mint-ink)">
              <Calculator className="size-3.5" aria-hidden="true" />
              <span>احسب توفيرك مع قِسمة</span>
            </span>

            <button
              type="button"
              onClick={handleToggleAllOrReset}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3 text-xs font-semibold text-(--ink-secondary) transition-colors hover:border-(--border-strong) hover:text-(--ink-primary)"
            >
              {allSelected ? (
                <>
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span>إعادة الضبط</span>
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  <span>تحديد الكل ({eligiblePlans.length})</span>
                </>
              )}
            </button>
          </div>

          <h2
            id="savingsCalculatorHeading"
            className="m-0 text-[1.25rem] leading-[1.3] font-bold text-(--ink-primary) sm:text-[1.4rem]"
          >
            كم هتوفر في السنة؟
          </h2>
          <p className="mt-1.5 mb-4 text-[0.875rem] text-(--ink-secondary)">
            اختَر الاشتراكات اللي بتدفعها حالياً عشان تشوف الفرق بين السعر
            الرسمي وسعر قِسمة الشهري والسنوي بالجنيه.
          </p>

          <div
            role="group"
            aria-label="اختر الاشتراكات لحساب التوفير"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            {eligiblePlans.map(({ plan, monthlyTier }) => {
              const isSelected = activeSet.has(plan.slug);
              return (
                <button
                  key={plan.slug}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleSlug(plan.slug)}
                  className={cn(
                    "flex min-h-14 cursor-pointer items-center justify-between gap-2.5 rounded-(--qisma-radius-md) border px-3 py-2.5 text-start transition-[background-color,border-color,box-shadow] duration-180 ease-(--ease-out) active:scale-[0.985]",
                    isSelected
                      ? "border-(--mint-border) bg-(--surface-pill-active) shadow-[0_6px_16px_-8px_rgba(0,125,85,0.22)] ring-1 ring-(--mint-border)"
                      : "border-(--border-subtle) bg-(--surface-subtle) hover:border-(--border-strong)"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ServiceIcon
                      iconKey={plan.iconKey}
                      className="size-8 shrink-0 rounded-lg [&_svg]:size-4"
                    />
                    <div className="min-w-0">
                      <span className="block truncate text-[0.84rem] font-bold text-(--ink-primary)">
                        {plan.name}
                      </span>
                      <span className="inline-flex items-baseline gap-1 text-xs font-medium text-(--ink-muted)">
                        <span
                          dir="ltr"
                          className="font-[family-name:var(--font-num)] font-bold text-(--ink-secondary) tabular-nums [unicode-bidi:isolate]"
                        >
                          {formatEgp(monthlyTier.priceEgp)}
                        </span>
                        <span>ج.م / شهر</span>
                      </span>
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                      isSelected
                        ? "border-(--qisma-accent) bg-(--qisma-accent) text-white"
                        : "border-(--border-strong) bg-transparent"
                    )}
                  >
                    {isSelected && <Check className="size-3" strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* End Column: Savings Summary */}
        <div className="qisma-glass-recessed flex flex-col justify-between gap-4 rounded-(--qisma-radius-md) p-5">
          {selectedItems.length > 0 && firstSelected ? (
            <>
              <div className="flex flex-col gap-2 border-b border-(--border-subtle) pb-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-(--ink-muted)">
                    السعر الرسمي الشهري
                  </span>
                  <span className="inline-flex items-baseline gap-1 font-medium text-(--ink-faint) line-through">
                    <span
                      dir="ltr"
                      className="font-[family-name:var(--font-num)] tabular-nums [unicode-bidi:isolate]"
                    >
                      {formatEgp(officialMonthly)}
                    </span>
                    <span>ج.م</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-(--ink-secondary)">
                    في قِسمة شهرياً
                  </span>
                  <span className="inline-flex items-baseline gap-1 font-bold text-(--ink-primary)">
                    <span
                      dir="ltr"
                      className="font-[family-name:var(--font-num)] tabular-nums [unicode-bidi:isolate]"
                    >
                      {formatEgp(qismaMonthly)}
                    </span>
                    <span>ج.م</span>
                  </span>
                </div>
              </div>

              <div>
                <span className="mb-1 block text-xs font-semibold text-(--ink-muted)">
                  التوفير السنوي المتوقع
                </span>
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span
                    dir="ltr"
                    className="font-[family-name:var(--font-num)] text-[2.2rem] leading-[1.05] font-bold text-(--qisma-accent) tabular-nums [unicode-bidi:isolate]"
                  >
                    {formatEgp(annualSavings)}
                  </span>
                  <span className="text-sm font-bold text-(--ink-secondary)">
                    ج.م / سنة
                  </span>
                </div>

                <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-(--mint-border) bg-(--mint-soft) px-3 py-1 text-xs font-bold text-(--mint-ink)">
                  <span>
                    وفر {formatEgp(monthlySavings)} ج.م شهرياً • بنسبة{" "}
                    {savingsPct}%
                  </span>
                </span>
              </div>

              <Link
                href={`/checkout?plan=${encodeURIComponent(firstSelected.plan.slug)}&tier=monthly`}
                className="qisma-btn-primary min-h-12 w-full justify-center text-[0.92rem] font-bold no-underline"
              >
                <span>ابدأ التوفير الآن</span>
                <ArrowLeft className="size-4" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <div className="flex min-h-[210px] flex-col items-center justify-center gap-3 text-center">
              <span
                aria-hidden="true"
                className="inline-flex size-11 items-center justify-center rounded-2xl border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)"
              >
                <Calculator className="size-5" />
              </span>
              <p className="m-0 max-w-[26ch] text-sm font-medium text-(--ink-secondary)">
                اختَر باقة واحدة على الأقل من القائمة لحساب إجمالي توفيرك
                السنوي.
              </p>
              <button
                type="button"
                onClick={() => setSelectedSlugs(initialSlugs)}
                className="qisma-btn-ghost min-h-10 px-4 text-xs"
              >
                <span>اختيار الباقات المقترحة</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
