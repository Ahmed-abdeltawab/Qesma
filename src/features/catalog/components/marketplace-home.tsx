"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  HelpCircle,
  LayoutGrid,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { ResponsiveGlassSheet } from "@/components/shared/responsive-glass-sheet";
import type { PlanCategory } from "@/db/schema";
import { cn } from "@/lib/utils";
import { PLAN_CATEGORY_LIST } from "../categories";
import type { CatalogSummary } from "../types";
import { CategoryIcon } from "./category-icon";
import { PlanCard } from "./plan-card";

interface MarketplaceHomeProps {
  catalog: CatalogSummary;
}

const HOME_VISIBLE_LIMIT = 8;

export function MarketplaceHome({ catalog }: MarketplaceHomeProps) {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = React.useState<
    PlanCategory | "all"
  >("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [guideOpen, setGuideOpen] = React.useState(false);
  const [guideTab, setGuideTab] = React.useState<"subscriber" | "owner">(
    "subscriber"
  );

  const filteredPlans = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.plans.filter((plan) => {
      if (selectedCategory !== "all" && plan.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        plan.name.toLowerCase().includes(q) ||
        plan.subtitle.toLowerCase().includes(q) ||
        plan.slug.toLowerCase().includes(q)
      );
    });
  }, [catalog.plans, selectedCategory, searchQuery]);

  const visiblePlans = filteredPlans.slice(0, HOME_VISIBLE_LIMIT);

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (selectedCategory !== "all") {
      params.set("category", selectedCategory);
    }
    if (searchQuery.trim()) {
      params.set("q", searchQuery.trim());
    }
    const qs = params.toString();
    router.push(qs ? `/plans?${qs}` : "/plans");
  };

  return (
    <div className="flex flex-col gap-6 md:gap-7">
      {/* Compact App Hub Header */}
      <section
        aria-labelledby="hubHeading"
        className="qisma-glass-featured flex flex-col gap-4 rounded-(--qisma-radius-lg) p-5 md:flex-row md:items-center md:justify-between md:p-6"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div>
            <h1
              id="hubHeading"
              className="m-0 text-[clamp(1.6rem,3.4vw,2.35rem)] leading-[1.15] font-bold tracking-[-0.02em] text-(--ink-primary)"
            >
              اشتراك كامل.{" "}
              <span className="text-(--qisma-accent)">سعر مقسوم.</span>
            </h1>
            <p className="mt-1 mb-0 text-sm font-medium text-(--ink-secondary)">
              اختر مقعدك في باقة عائلية أو شارك مقاعد باقتك.
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="relative flex w-full max-w-[480px] items-center"
          >
            <Search
              className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن YouTube, Spotify, Microsoft 365..."
              aria-label="ابحث عن باقة عائلية"
              className="qisma-input min-h-11 w-full rounded-full ps-10 pe-4 text-sm"
            />
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 md:shrink-0 md:flex-col md:items-stretch lg:flex-row lg:items-center">
          <Link
            href="/plans"
            className="qisma-btn-primary min-h-12 flex-1 px-6 text-sm font-bold whitespace-nowrap no-underline sm:flex-initial"
          >
            <LayoutGrid className="size-4" aria-hidden="true" />
            <span>تصفح الباقات</span>
          </Link>

          <Link
            href="/share"
            className="qisma-btn-ghost min-h-12 flex-1 px-5 text-sm font-bold whitespace-nowrap no-underline sm:flex-initial"
          >
            <Plus className="size-4" strokeWidth={2.4} aria-hidden="true" />
            <span>شارك باقتك واكسب</span>
          </Link>
        </div>
      </section>

      {/* Category Filter Pills */}
      <div
        role="tablist"
        aria-label="تصنيفات الباقات العائلية"
        className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === "all"}
          onClick={() => setSelectedCategory("all")}
          className={cn(
            "inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-xs font-bold whitespace-nowrap transition-colors md:text-sm",
            selectedCategory === "all"
              ? "border-(--mint-border) bg-(--cta-bg) text-(--cta-ink)"
              : "border-(--border-subtle) bg-(--glass-card-bg) text-(--ink-secondary) hover:border-(--border-strong) hover:text-(--ink-primary)"
          )}
        >
          <span>الكل</span>
          <span className="font-[family-name:var(--font-num)] text-[0.72rem] opacity-80 tabular-nums">
            {catalog.counts.all}
          </span>
        </button>

        {PLAN_CATEGORY_LIST.map((cat) => {
          const isActive = selectedCategory === cat.key;
          const count = catalog.counts.byCategory[cat.key] ?? 0;
          return (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedCategory(cat.key)}
              className={cn(
                "inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-xs font-bold whitespace-nowrap transition-colors md:text-sm",
                isActive
                  ? "border-(--mint-border) bg-(--cta-bg) text-(--cta-ink)"
                  : "border-(--border-subtle) bg-(--glass-card-bg) text-(--ink-secondary) hover:border-(--border-strong) hover:text-(--ink-primary)"
              )}
            >
              <CategoryIcon category={cat.key} className="size-3.5" />
              <span>{cat.label}</span>
              <span className="font-[family-name:var(--font-num)] text-[0.72rem] opacity-80 tabular-nums">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Plans Grid */}
      <section aria-label="الباقات العائلية" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="m-0 text-base font-bold text-(--ink-primary) md:text-lg">
            {selectedCategory === "all"
              ? "الأكثر طلباً"
              : PLAN_CATEGORY_LIST.find((c) => c.key === selectedCategory)
                  ?.label}
          </h2>

          <Link
            href={
              selectedCategory === "all"
                ? "/plans"
                : `/plans?category=${selectedCategory}`
            }
            className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-(--qisma-accent) no-underline hover:underline md:text-sm"
          >
            <span>عرض كل الباقات</span>
            <ArrowLeft className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {visiblePlans.length === 0 ? (
          <div className="qisma-glass-card rounded-(--qisma-radius-lg) p-8 text-center">
            <p className="m-0 text-sm font-bold text-(--ink-primary)">
              لا توجد باقة مطابقة لبحثك
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
              }}
              className="qisma-btn-ghost mt-3 min-h-10 px-4 text-xs"
            >
              مسح الفلتر
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {visiblePlans.map((plan, index) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                isFeatured={index === 0 && selectedCategory === "all"}
              />
            ))}
          </div>
        )}
      </section>

      {/* Compact 1-line Trust Bar + Lightweight How-It-Works Sheet Trigger */}
      <div className="qisma-glass-recessed flex flex-wrap items-center justify-between gap-3 rounded-(--qisma-radius-md) px-4 py-3 text-xs font-semibold text-(--ink-secondary)">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck
              className="size-3.5 text-(--qisma-accent)"
              aria-hidden="true"
            />
            <span>دعوة رسمية</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock
              className="size-3.5 text-(--qisma-accent)"
              aria-hidden="true"
            />
            <span>بدون كلمة مرور</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Wallet
              className="size-3.5 text-(--qisma-accent)"
              aria-hidden="true"
            />
            <span>إنستاباي وفودافون كاش</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-(--qisma-accent) hover:underline"
        >
          <HelpCircle className="size-3.5" aria-hidden="true" />
          <span>كيف تعمل قِسمة؟</span>
        </button>
      </div>

      <ResponsiveGlassSheet
        open={guideOpen}
        onOpenChange={setGuideOpen}
        title="كيف تعمل قِسمة؟"
        description="دليل سريع للمشترك والمالك"
      >
        <div className="flex flex-col gap-4">
          <div
            role="tablist"
            className="qisma-glass-recessed grid grid-cols-2 gap-1 rounded-full p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={guideTab === "subscriber"}
              onClick={() => setGuideTab("subscriber")}
              className={cn(
                "min-h-9 cursor-pointer rounded-full text-xs font-bold transition-colors",
                guideTab === "subscriber"
                  ? "bg-(--cta-bg) text-(--cta-ink)"
                  : "text-(--ink-muted)"
              )}
            >
              كمشترك
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={guideTab === "owner"}
              onClick={() => setGuideTab("owner")}
              className={cn(
                "min-h-9 cursor-pointer rounded-full text-xs font-bold transition-colors",
                guideTab === "owner"
                  ? "bg-(--cta-bg) text-(--cta-ink)"
                  : "text-(--ink-muted)"
              )}
            >
              كمالك باقة
            </button>
          </div>

          {guideTab === "subscriber" ? (
            <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm font-medium text-(--ink-primary)">
              <li className="qisma-glass-recessed flex items-center gap-3 rounded-(--qisma-radius-sm) px-3.5 py-2.5">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-(--mint-soft) font-[family-name:var(--font-num)] text-xs font-bold text-(--mint-ink)">
                  1
                </span>
                <span>اختر الباقة وانضم لمجموعة مالك أو مقعد رسمي.</span>
              </li>
              <li className="qisma-glass-recessed flex items-center gap-3 rounded-(--qisma-radius-sm) px-3.5 py-2.5">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-(--mint-soft) font-[family-name:var(--font-num)] text-xs font-bold text-(--mint-ink)">
                  2
                </span>
                <span>حوّل عبر إنستاباي أو فودافون كاش وارفع الإيصال.</span>
              </li>
              <li className="qisma-glass-recessed flex items-center gap-3 rounded-(--qisma-radius-sm) px-3.5 py-2.5">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-(--mint-soft) font-[family-name:var(--font-num)] text-xs font-bold text-(--mint-ink)">
                  3
                </span>
                <span>تستلم دعوة رسمية على إيميلك بدون كلمة مرور.</span>
              </li>
            </ol>
          ) : (
            <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm font-medium text-(--ink-primary)">
              <li className="qisma-glass-recessed flex items-center gap-3 rounded-(--qisma-radius-sm) px-3.5 py-2.5">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-(--mint-soft) font-[family-name:var(--font-num)] text-xs font-bold text-(--mint-ink)">
                  1
                </span>
                <span>سجّل دخولك واختر الباقة العائلية التي تملكها.</span>
              </li>
              <li className="qisma-glass-recessed flex items-center gap-3 rounded-(--qisma-radius-sm) px-3.5 py-2.5">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-(--mint-soft) font-[family-name:var(--font-num)] text-xs font-bold text-(--mint-ink)">
                  2
                </span>
                <span>حدّد عدد المقاعد الفاضية وشاهد عائدك الشهري.</span>
              </li>
              <li className="qisma-glass-recessed flex items-center gap-3 rounded-(--qisma-radius-sm) px-3.5 py-2.5">
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-(--mint-soft) font-[family-name:var(--font-num)] text-xs font-bold text-(--mint-ink)">
                  3
                </span>
                <span>أضف وسيلة الاستلام وتابع مقاعدك من «حسابي».</span>
              </li>
            </ol>
          )}

          <div className="flex gap-2.5 pt-1">
            <Link
              href={guideTab === "subscriber" ? "/plans" : "/share"}
              onClick={() => setGuideOpen(false)}
              className="qisma-btn-primary min-h-11 flex-1 text-sm font-bold no-underline"
            >
              <span>
                {guideTab === "subscriber" ? "تصفح الباقات" : "شارك باقتك الآن"}
              </span>
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </ResponsiveGlassSheet>
    </div>
  );
}
