"use client";

import { CheckCircle2, Clock3, Hourglass, Wallet } from "lucide-react";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { AdminOrderStatusFilter, AdminOrdersKpi } from "../types";

interface AdminKpiStripProps {
  kpi: AdminOrdersKpi;
  activeFilter: AdminOrderStatusFilter;
  onSelectFilter: (filter: AdminOrderStatusFilter) => void;
}

export function AdminKpiStrip({
  kpi,
  activeFilter,
  onSelectFilter,
}: AdminKpiStripProps) {
  return (
    <section
      aria-label="ملخص الطلبات"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      <button
        type="button"
        aria-pressed={activeFilter === "pending_review"}
        onClick={() =>
          onSelectFilter(
            activeFilter === "pending_review" ? "all" : "pending_review"
          )
        }
        className={cn(
          "qisma-glass-card qisma-glass-card-hover flex cursor-pointer flex-col items-start gap-2 rounded-(--qisma-radius-md) p-4 text-start",
          activeFilter === "pending_review" &&
            "border-(--status-pending-border) ring-1 ring-(--status-pending-border)"
        )}
      >
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-xs font-semibold text-(--ink-muted)">
            بانتظار المراجعة
          </span>
          <span
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-xl border",
              kpi.pendingReviewCount > 0
                ? "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)"
                : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)"
            )}
          >
            <Clock3 className="size-4" aria-hidden="true" />
          </span>
        </div>
        <span
          dir="ltr"
          className="font-[family-name:var(--font-num)] text-2xl font-bold text-(--ink-primary) tabular-nums"
        >
          {kpi.pendingReviewCount}
        </span>
        <span className="text-[0.75rem] text-(--ink-muted)">
          {kpi.pendingReviewCount > 0
            ? "اضغط للعرض والمراجعة"
            : "لا توجد طلبات معلّقة"}
        </span>
      </button>

      <button
        type="button"
        aria-pressed={activeFilter === "in_progress"}
        onClick={() =>
          onSelectFilter(
            activeFilter === "in_progress" ? "all" : "in_progress"
          )
        }
        className={cn(
          "qisma-glass-card qisma-glass-card-hover flex cursor-pointer flex-col items-start gap-2 rounded-(--qisma-radius-md) p-4 text-start",
          activeFilter === "in_progress" &&
            "border-(--status-info-border) ring-1 ring-(--status-info-border)"
        )}
      >
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-xs font-semibold text-(--ink-muted)">
            قيد التفعيل
          </span>
          <span className="inline-flex size-8 items-center justify-center rounded-xl border border-(--status-info-border) bg-(--status-info-bg) text-(--status-info-ink)">
            <Hourglass className="size-4" aria-hidden="true" />
          </span>
        </div>
        <span
          dir="ltr"
          className="font-[family-name:var(--font-num)] text-2xl font-bold text-(--ink-primary) tabular-nums"
        >
          {kpi.inProgressCount}
        </span>
        <span className="text-[0.75rem] text-(--ink-muted)">
          تحقق من الدفع أو دعوة مُرسلة
        </span>
      </button>

      <button
        type="button"
        aria-pressed={activeFilter === "active"}
        onClick={() =>
          onSelectFilter(activeFilter === "active" ? "all" : "active")
        }
        className={cn(
          "qisma-glass-card qisma-glass-card-hover flex cursor-pointer flex-col items-start gap-2 rounded-(--qisma-radius-md) p-4 text-start",
          activeFilter === "active" &&
            "border-(--mint-border) ring-1 ring-(--mint-border)"
        )}
      >
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-xs font-semibold text-(--ink-muted)">
            اشتراكات نشطة
          </span>
          <span className="inline-flex size-8 items-center justify-center rounded-xl border border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)">
            <CheckCircle2 className="size-4" aria-hidden="true" />
          </span>
        </div>
        <span
          dir="ltr"
          className="font-[family-name:var(--font-num)] text-2xl font-bold text-(--ink-primary) tabular-nums"
        >
          {kpi.activeCount}
        </span>
        <span className="text-[0.75rem] text-(--ink-muted)">
          {kpi.expiringSoonCount > 0
            ? `${kpi.expiringSoonCount} ينتهي خلال 48 ساعة`
            : `إجمالي الطلبات: ${kpi.totalCount}`}
        </span>
      </button>

      <div className="qisma-glass-card flex flex-col items-start gap-2 rounded-(--qisma-radius-md) p-4 text-start">
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-xs font-semibold text-(--ink-muted)">
            الإيرادات المؤكدة
          </span>
          <span className="inline-flex size-8 items-center justify-center rounded-xl border border-(--mint-border) bg-(--mint-soft) text-(--qisma-accent)">
            <Wallet className="size-4" aria-hidden="true" />
          </span>
        </div>
        <span
          dir="ltr"
          className="font-[family-name:var(--font-num)] text-2xl font-bold text-(--ink-primary) tabular-nums"
        >
          {formatEgp(kpi.confirmedRevenueEgp)}{" "}
          <span className="text-sm font-semibold text-(--ink-muted)">ج.م</span>
        </span>
        <span className="text-[0.75rem] text-(--ink-muted)">
          {kpi.hasCostData
            ? kpi.costedOrdersCount === kpi.paidOrdersCount
              ? `الهامش التقديري: ${formatEgp(kpi.confirmedMarginEgp)} ج.م`
              : `هامش ${kpi.costedOrdersCount} من ${kpi.paidOrdersCount} طلب: ${formatEgp(kpi.confirmedMarginEgp)} ج.م`
            : "تشمل الطلبات المؤكدة والنشطة"}
        </span>
      </div>
    </section>
  );
}
