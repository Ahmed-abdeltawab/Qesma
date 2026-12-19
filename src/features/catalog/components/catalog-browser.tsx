"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import type { CatalogPlan, CatalogSummary } from "../types";
import { PlanCard } from "./plan-card";
import { PlanDetailsSheet } from "./plan-details-sheet";

interface CatalogBrowserProps {
  catalog: CatalogSummary;
}

export function CatalogBrowser({ catalog }: CatalogBrowserProps) {
  const [activePlanSlug, setActivePlanSlug] = React.useState<string | null>(
    null
  );

  const activePlan: CatalogPlan | null = React.useMemo(
    () => catalog.plans.find((plan) => plan.slug === activePlanSlug) ?? null,
    [catalog.plans, activePlanSlug]
  );

  const familySavingsText = catalog.familySavingsRange
    ? catalog.familySavingsRange.min === catalog.familySavingsRange.max
      ? `توفير ${catalog.familySavingsRange.min}% شهرياً`
      : `توفير ${catalog.familySavingsRange.min}% – ${catalog.familySavingsRange.max}% شهرياً`
    : "توفير حتى 73% شهرياً";

  return (
    <section
      id="catalog"
      aria-label="الباقات المتاحة"
      className="scroll-mt-24"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 md:mb-8">
        <div>
          <h2 className="m-0 text-xl font-bold text-(--ink-primary) md:text-2xl">
            الباقات العائلية
          </h2>
          <p className="mt-1 mb-0 text-xs font-medium text-(--ink-muted)">
            مقعد خاص بحسابك الشخصي في باقات عائلية رسمية بتكلفة شهرية مقسومة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-(--mint-border) bg-(--mint-soft) px-3 py-1 text-xs font-bold text-(--mint-ink)">
            {familySavingsText}
          </span>
          <div className="qisma-glass-recessed inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.8125rem] font-semibold text-(--ink-secondary)">
            <ShieldCheck
              className="size-4 shrink-0 text-(--qisma-accent)"
              aria-hidden="true"
            />
            <span>تفعيل رسمي على إيميلك الشخصي · بدون كلمة مرور أبداً</span>
          </div>
        </div>
      </div>

      {catalog.plans.length === 0 ? (
        <div className="qisma-glass-card rounded-(--qisma-radius-lg) p-8 text-center">
          <p className="m-0 text-base font-semibold text-(--ink-primary)">
            لا توجد باقات متاحة حالياً
          </p>
          <p className="mt-1.5 mb-0 text-sm text-(--ink-muted)">
            نعمل على تحديث الباقات المتوفرة. يرجى المحاولة لاحقاً.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {catalog.plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              isFeatured={plan.slug === "youtube-premium"}
              onOpenDetails={setActivePlanSlug}
            />
          ))}
        </div>
      )}

      <PlanDetailsSheet
        plan={activePlan}
        onClose={() => setActivePlanSlug(null)}
      />
    </section>
  );
}
