"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TierKey } from "@/db/schema";
import type {
  CatalogPlan,
  CatalogSummary,
  CatalogTrackFilter,
} from "../types";
import { PlanCard } from "./plan-card";
import { PlanDetailsSheet } from "./plan-details-sheet";

interface CatalogBrowserProps {
  catalog: CatalogSummary;
}

export function CatalogBrowser({ catalog }: CatalogBrowserProps) {
  const [activeTrack, setActiveTrack] =
    React.useState<CatalogTrackFilter>("all");
  const [selectedTiers, setSelectedTiers] = React.useState<
    Record<string, TierKey>
  >(() => {
    const initial: Record<string, TierKey> = {};
    for (const plan of catalog.plans) {
      initial[plan.slug] = plan.defaultTierKey;
    }
    return initial;
  });
  const [activePlanSlug, setActivePlanSlug] = React.useState<string | null>(
    null
  );

  const familyPlans = React.useMemo(
    () => catalog.plans.filter((plan) => plan.track === "family"),
    [catalog.plans]
  );

  const aiPlans = React.useMemo(
    () => catalog.plans.filter((plan) => plan.track === "ai"),
    [catalog.plans]
  );

  const activePlan: CatalogPlan | null = React.useMemo(
    () => catalog.plans.find((plan) => plan.slug === activePlanSlug) ?? null,
    [catalog.plans, activePlanSlug]
  );

  const handleSelectTier = React.useCallback((slug: string, tierKey: TierKey) => {
    setSelectedTiers((prev) => ({ ...prev, [slug]: tierKey }));
  }, []);

  const showFamily = activeTrack === "all" || activeTrack === "family";
  const showAi = activeTrack === "all" || activeTrack === "ai";

  const familySavingsText = catalog.familySavingsRange
    ? catalog.familySavingsRange.min === catalog.familySavingsRange.max
      ? `توفير ${catalog.familySavingsRange.min}% شهرياً`
      : `توفير ${catalog.familySavingsRange.min}% – ${catalog.familySavingsRange.max}% شهرياً`
    : "توفير حتى 73% شهرياً";

  const tabs: Array<{
    key: CatalogTrackFilter;
    label: string;
    count: number;
  }> = [
    { key: "all", label: "الكل", count: catalog.counts.all },
    { key: "family", label: "عائلية", count: catalog.counts.family },
    { key: "ai", label: "ذكاء اصطناعي", count: catalog.counts.ai },
  ];

  return (
    <section id="catalog" aria-label="الباقات المتاحة">
      <div className="mb-5 flex flex-col gap-3 md:mb-6 md:flex-row md:items-center md:justify-between">
        <div
          role="tablist"
          aria-label="تصفية المسارات"
          className="qisma-glass-card grid grid-cols-3 gap-1 rounded-full p-[5px] shadow-[var(--glass-card-specular),0_4px_16px_-8px_rgba(15,23,42,0.06)] md:inline-flex md:w-auto"
        >
          {tabs.map((tab) => {
            const isSelected = activeTrack === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTrack(tab.key)}
                className={cn(
                  "inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-[0.84rem] whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-(--ease-out) md:px-[18px] md:text-[0.875rem]",
                  isSelected
                    ? "bg-(--cta-bg) font-semibold text-(--cta-ink) shadow-[0_2px_8px_-2px_rgba(9,61,56,0.24)]"
                    : "font-medium text-(--ink-muted) hover:text-(--ink-primary)"
                )}
              >
                <span>{tab.label}</span>
                <span className="font-[family-name:var(--font-num)] text-xs opacity-80">
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-(--ink-secondary)">
          <ShieldCheck
            className="size-[15px] text-(--qisma-accent)"
            aria-hidden="true"
          />
          <span>تفعيل رسمي · بدون مشاركة باسورد</span>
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
        <div className="flex flex-col gap-8">
          {showFamily && familyPlans.length > 0 && (
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-[1.0625rem] font-bold text-(--ink-primary)">
                  الباقات العائلية
                </h2>
                <span className="inline-flex items-center rounded-full border border-(--mint-border) bg-(--mint-soft) px-3 py-1 text-[0.78rem] font-semibold text-(--mint-ink)">
                  {familySavingsText}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {familyPlans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    selectedTierKey={
                      selectedTiers[plan.slug] ?? plan.defaultTierKey
                    }
                    onSelectTier={handleSelectTier}
                    onOpenDetails={setActivePlanSlug}
                  />
                ))}
              </div>
            </div>
          )}

          {showAi && aiPlans.length > 0 && (
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-[1.0625rem] font-bold text-(--ink-primary)">
                  باقات الذكاء الاصطناعي
                </h2>
                <span className="inline-flex items-center rounded-full border border-(--track-badge-border) bg-(--track-badge-bg) px-3 py-1 text-[0.78rem] font-semibold text-(--track-badge-ink)">
                  بدون فيزا دولية · إيجار مؤقت أو شهري
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {aiPlans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    selectedTierKey={
                      selectedTiers[plan.slug] ?? plan.defaultTierKey
                    }
                    onSelectTier={handleSelectTier}
                    onOpenDetails={setActivePlanSlug}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <PlanDetailsSheet
        plan={activePlan}
        selectedTierKey={
          activePlan
            ? (selectedTiers[activePlan.slug] ?? activePlan.defaultTierKey)
            : null
        }
        onSelectTier={handleSelectTier}
        onClose={() => setActivePlanSlug(null)}
      />
    </section>
  );
}
