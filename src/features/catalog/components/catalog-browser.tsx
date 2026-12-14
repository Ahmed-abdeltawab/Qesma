"use client";

import * as React from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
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

const VALID_TRACKS: CatalogTrackFilter[] = ["all", "family", "ai"];
const TRACK_QUERY_EVENT = "qisma-track-query-change";

function subscribeTrackQuery(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", callback);
  window.addEventListener(TRACK_QUERY_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(TRACK_QUERY_EVENT, callback);
  };
}

function getTrackQuerySnapshot(): CatalogTrackFilter {
  if (typeof window === "undefined") return "all";
  const param = new URLSearchParams(window.location.search).get("track");
  return param && VALID_TRACKS.includes(param as CatalogTrackFilter)
    ? (param as CatalogTrackFilter)
    : "all";
}

function getServerTrackQuerySnapshot(): CatalogTrackFilter {
  return "all";
}

export function CatalogBrowser({ catalog }: CatalogBrowserProps) {
  const activeTrack = React.useSyncExternalStore(
    subscribeTrackQuery,
    getTrackQuerySnapshot,
    getServerTrackQuerySnapshot
  );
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

  const handleTrackChange = React.useCallback((nextTrack: CatalogTrackFilter) => {
    if (typeof window === "undefined") return;
    try {
      const nextUrl = new URL(window.location.href);
      if (nextTrack === "all") {
        nextUrl.searchParams.delete("track");
      } else {
        nextUrl.searchParams.set("track", nextTrack);
      }
      window.history.replaceState({}, "", nextUrl.toString());
      window.dispatchEvent(new Event(TRACK_QUERY_EVENT));
    } catch {
      // Ignore history errors in restricted contexts
    }
  }, []);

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

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const delta = event.key === "ArrowLeft" ? 1 : -1;
    const nextIndex = (index + delta + tabs.length) % tabs.length;
    handleTrackChange(tabs[nextIndex].key);
  };

  return (
    <section
      id="catalog"
      aria-label="الباقات المتاحة"
      className="scroll-mt-24"
    >
      <div className="mb-6 flex flex-col gap-3 md:mb-8 md:flex-row md:items-center md:justify-between">
        <div
          role="tablist"
          aria-label="تصفية المسارات"
          className="qisma-glass-card grid grid-cols-3 gap-1 rounded-full p-[5px] md:inline-flex md:w-auto"
        >
          {tabs.map((tab, index) => {
            const isSelected = activeTrack === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => handleTrackChange(tab.key)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-[0.84rem] whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-(--ease-out) md:px-[18px] md:text-[0.875rem]",
                  isSelected
                    ? "bg-(--cta-bg) font-semibold text-(--cta-ink) shadow-[0_2px_10px_-2px_rgba(9,61,56,0.28)]"
                    : "font-medium text-(--ink-muted) hover:text-(--ink-primary)"
                )}
              >
                <span>{tab.label}</span>
                <span className="font-[family-name:var(--font-num)] text-xs opacity-85 tabular-nums">
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="qisma-glass-recessed inline-flex items-center gap-2 self-start rounded-full px-3.5 py-2 text-[0.8125rem] font-semibold text-(--ink-secondary) md:self-auto">
          <ShieldCheck
            className="size-4 shrink-0 text-(--qisma-accent)"
            aria-hidden="true"
          />
          <span>تفعيل رسمي على إيميلك الشخصي · بدون كلمة مرور أبداً</span>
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
        <div className="flex flex-col gap-10 md:gap-12">
          {showFamily && familyPlans.length > 0 && (
            <div>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="m-0 text-xl font-bold text-(--ink-primary) md:text-2xl">
                    الباقات العائلية
                  </h2>
                  <p className="mt-1 mb-0 text-xs font-medium text-(--ink-muted)">
                    مقعد خاص بحسابك الشخصي في باقات عائلية رسمية بتكلفة شهرية
                    مقسومة.
                  </p>
                </div>
                <span className="inline-flex items-center rounded-full border border-(--mint-border) bg-(--mint-soft) px-3 py-1 text-xs font-bold text-(--mint-ink)">
                  {familySavingsText}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {familyPlans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    isFeatured={plan.slug === "youtube-premium"}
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
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="m-0 text-xl font-bold text-(--ink-primary) md:text-2xl">
                    باقات الذكاء الاصطناعي
                  </h2>
                  <p className="mt-1 mb-0 text-xs font-medium text-(--ink-muted)">
                    ادفع بالجنيه المصري مع خيار الإيجار المؤقت (3 أو 7 أيام) أو
                    الاشتراك الشهري.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-(--track-badge-border) bg-(--track-badge-bg) px-3 py-1 text-xs font-semibold text-(--track-badge-ink)">
                  <Sparkles
                    className="size-3.5 text-(--qisma-accent)"
                    aria-hidden="true"
                  />
                  <span>بدون فيزا دولية · إيجار مرن أو شهري</span>
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {aiPlans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    isFeatured={plan.slug === "claude-team"}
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
