"use client";

import Link from "next/link";
import { ArrowLeftRight, Check, Loader2, Users } from "lucide-react";
import { ServiceIcon } from "@/components/shared/service-icon";
import { formatEgp } from "@/lib/formatters";
import type { CheckoutPlanOption, CheckoutTierOption } from "../types";

interface OrderSummaryCardProps {
  activePlan: CheckoutPlanOption;
  activeTier: CheckoutTierOption;
  selectedGroupName: string;
  isSubmitting: boolean;
  hideDesktopSubmit?: boolean;
}

export function OrderSummaryCard({
  activePlan,
  activeTier,
  selectedGroupName,
  isSubmitting,
  hideDesktopSubmit = false,
}: OrderSummaryCardProps) {
  const isMonthlyComparison =
    activeTier.tierKey === "monthly" &&
    activePlan.officialMonthlyPriceEgp !== null &&
    activePlan.officialMonthlyPriceEgp > activeTier.priceEgp;
  const savedAmount = isMonthlyComparison
    ? (activePlan.officialMonthlyPriceEgp ?? 0) - activeTier.priceEgp
    : null;

  return (
    <div className="qisma-glass-featured rounded-(--qisma-radius-lg) p-5 md:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <ServiceIcon iconKey={activePlan.iconKey} />
          <div className="min-w-0">
            <h2
              dir="ltr"
              className="m-0 truncate text-right font-[family-name:var(--font-num)] text-[1.08rem] leading-[1.25] font-bold text-(--ink-primary) [unicode-bidi:isolate]"
            >
              {activePlan.name}
            </h2>
            <p className="mt-0.5 mb-0 text-[0.8125rem] text-(--ink-muted)">
              {activePlan.subtitle}
            </p>
          </div>
        </div>

        {activePlan.displayBadge && (
          <span className="inline-flex shrink-0 items-center rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-1 text-xs font-bold whitespace-nowrap text-(--mint-ink)">
            {activePlan.displayBadge}
          </span>
        )}
      </div>

      {/* Selected P2P Owner Group */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-3.5">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-(--mint-border) bg-(--mint-soft) px-3 py-1 text-xs font-bold text-(--mint-ink)">
          <Users className="size-3.5 shrink-0" aria-hidden="true" />
          <span>مجموعة {selectedGroupName}</span>
        </div>

        <Link
          href={`/plans/${encodeURIComponent(activePlan.slug)}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-(--qisma-accent) no-underline hover:underline"
        >
          <ArrowLeftRight className="size-3.5" aria-hidden="true" />
          <span>تغيير المجموعة</span>
        </Link>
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
                <span className="font-[family-name:var(--font-num)] font-semibold text-(--ink-muted) line-through tabular-nums">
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
          <span>رسوم الضمان والتحقق</span>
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
                className="mt-0.5 size-[15px] shrink-0 text-(--qisma-accent)"
                strokeWidth={2.4}
                aria-hidden="true"
              />
              <span>{guarantee}</span>
            </li>
          ))}
        </ul>
      )}

      {!hideDesktopSubmit && (
        <div className="hidden lg:block">
          <button
            type="submit"
            disabled={isSubmitting}
            className="qisma-btn-primary min-h-[50px] w-full text-[0.95rem] font-bold disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>جاري إرسال الطلب…</span>
              </>
            ) : (
              <span>تأكيد الطلب وإرسال الإيصال</span>
            )}
          </button>
          <p className="mt-2.5 mb-0 text-center text-[0.78rem] leading-relaxed text-(--ink-muted)">
            بعد تأكيد التحويل، يرسل المالك الدعوة خلال 24 ساعة بضمان قِسمة
          </p>
        </div>
      )}
    </div>
  );
}
