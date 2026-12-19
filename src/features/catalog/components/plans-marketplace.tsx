"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Search, X } from "lucide-react";
import type { PlanCategory } from "@/db/schema";
import { cn } from "@/lib/utils";
import { PLAN_CATEGORY_LIST } from "../categories";
import type { CatalogPlan } from "../types";
import { CategoryIcon } from "./category-icon";
import { PlanCard } from "./plan-card";

type SortMode = "popular" | "price_asc" | "savings_desc";

interface PlansMarketplaceProps {
  plans: CatalogPlan[];
  initialCategory?: PlanCategory | "all";
  initialQuery?: string;
}

export function PlansMarketplace({
  plans,
  initialCategory = "all",
  initialQuery = "",
}: PlansMarketplaceProps) {
  const [category, setCategory] = React.useState<PlanCategory | "all">(
    initialCategory
  );
  const [query, setQuery] = React.useState(initialQuery);
  const [sortMode, setSortMode] = React.useState<SortMode>("popular");
  const [prevInitialCategory, setPrevInitialCategory] =
    React.useState(initialCategory);
  const [prevInitialQuery, setPrevInitialQuery] = React.useState(initialQuery);

  if (prevInitialCategory !== initialCategory) {
    setPrevInitialCategory(initialCategory);
    setCategory(initialCategory);
  }

  if (prevInitialQuery !== initialQuery) {
    setPrevInitialQuery(initialQuery);
    setQuery(initialQuery);
  }

  const syncUrl = React.useCallback(
    (nextCat: PlanCategory | "all", nextQ: string) => {
      if (typeof window === "undefined") return;
      const url = new URL(window.location.href);
      if (nextCat === "all") {
        url.searchParams.delete("category");
      } else {
        url.searchParams.set("category", nextCat);
      }
      if (nextQ.trim()) {
        url.searchParams.set("q", nextQ.trim());
      } else {
        url.searchParams.delete("q");
      }
      window.history.replaceState({}, "", url.toString());
    },
    []
  );

  const categoryCounts = React.useMemo(() => {
    const counts: Record<PlanCategory, number> = {
      streaming: 0,
      music: 0,
      cloud: 0,
      productivity: 0,
    };
    for (const plan of plans) {
      counts[plan.category] = (counts[plan.category] ?? 0) + 1;
    }
    return counts;
  }, [plans]);

  const filteredPlans = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = plans.filter((plan) => {
      if (category !== "all" && plan.category !== category) {
        return false;
      }
      if (!q) return true;
      return (
        plan.name.toLowerCase().includes(q) ||
        plan.subtitle.toLowerCase().includes(q) ||
        plan.slug.toLowerCase().includes(q)
      );
    });

    if (sortMode === "price_asc") {
      return [...list].sort(
        (a, b) => (a.tiers[0]?.priceEgp ?? 0) - (b.tiers[0]?.priceEgp ?? 0)
      );
    }
    if (sortMode === "savings_desc") {
      return [...list].sort(
        (a, b) => (b.savingsPercent ?? 0) - (a.savingsPercent ?? 0)
      );
    }
    return [...list].sort((a, b) => {
      const aOpen = a.openSeatsCount ?? 0;
      const bOpen = b.openSeatsCount ?? 0;
      if (bOpen !== aOpen) return bOpen - aOpen;
      return a.sortOrder - b.sortOrder;
    });
  }, [plans, category, query, sortMode]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-[clamp(1.45rem,3vw,2rem)] leading-tight font-bold text-(--ink-primary)">
            الباقات العائلية
          </h1>
          <p className="mt-1 mb-0 text-sm text-(--ink-muted)">
            {filteredPlans.length} باقة متاحة للانضمام الفوري
          </p>
        </div>

        <Link
          href="/share"
          className="qisma-btn-ghost min-h-10 px-4 text-xs font-bold no-underline sm:text-sm"
        >
          <Plus className="size-4" strokeWidth={2.3} aria-hidden="true" />
          <span>شارك باقتك واكسب</span>
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="qisma-glass-card flex flex-col gap-3 rounded-(--qisma-radius-lg) p-3.5 md:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-[360px]">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-(--ink-muted)"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                syncUrl(category, e.target.value);
              }}
              placeholder="ابحث باسم الخدمة..."
              aria-label="ابحث باسم الخدمة"
              className="qisma-input min-h-10 w-full rounded-full ps-10 pe-9 text-sm"
            />
            {query && (
              <button
                type="button"
                aria-label="مسح البحث"
                onClick={() => {
                  setQuery("");
                  syncUrl(category, "");
                }}
                className="absolute end-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-(--ink-muted) hover:text-(--ink-primary)"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="ترتيب الباقات"
            className="qisma-glass-recessed inline-flex shrink-0 items-center gap-0.5 rounded-full p-1"
          >
            {(
              [
                { id: "popular", label: "الأبرز" },
                { id: "price_asc", label: "الأقل سعراً" },
                { id: "savings_desc", label: "الأعلى توفيراً" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortMode(opt.id)}
                className={cn(
                  "min-h-8 cursor-pointer rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors",
                  sortMode === opt.id
                    ? "bg-(--surface-pill-active) font-bold text-(--ink-primary) shadow-[0_1px_4px_rgba(7,38,34,0.08)]"
                    : "text-(--ink-muted) hover:text-(--ink-primary)"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div
          role="tablist"
          aria-label="التصنيفات"
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <button
            type="button"
            role="tab"
            aria-selected={category === "all"}
            onClick={() => {
              setCategory("all");
              syncUrl("all", query);
            }}
            className={cn(
              "inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold whitespace-nowrap transition-colors",
              category === "all"
                ? "border-(--mint-border) bg-(--cta-bg) text-(--cta-ink)"
                : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-secondary) hover:border-(--border-strong)"
            )}
          >
            <span>الكل</span>
            <span className="font-[family-name:var(--font-num)] text-[0.7rem] opacity-80 tabular-nums">
              {plans.length}
            </span>
          </button>

          {PLAN_CATEGORY_LIST.map((cat) => {
            const isSelected = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setCategory(cat.key);
                  syncUrl(cat.key, query);
                }}
                className={cn(
                  "inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold whitespace-nowrap transition-colors",
                  isSelected
                    ? "border-(--mint-border) bg-(--cta-bg) text-(--cta-ink)"
                    : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-secondary) hover:border-(--border-strong)"
                )}
              >
                <CategoryIcon category={cat.key} className="size-3.5" />
                <span>{cat.label}</span>
                <span className="font-[family-name:var(--font-num)] text-[0.7rem] opacity-80 tabular-nums">
                  {categoryCounts[cat.key] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Grid */}
      {filteredPlans.length === 0 ? (
        <div className="qisma-glass-card flex flex-col items-center gap-3 rounded-(--qisma-radius-lg) p-10 text-center">
          <p className="m-0 text-base font-bold text-(--ink-primary)">
            لا توجد نتائج مطابقة
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setQuery("");
              syncUrl("all", "");
            }}
            className="qisma-btn-primary min-h-10 px-5 text-xs font-bold"
          >
            عرض كل الباقات
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPlans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} />
          ))}
        </div>
      )}
    </div>
  );
}
