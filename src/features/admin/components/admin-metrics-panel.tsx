"use client";

import { BarChart3, Layers, Repeat, TrendingUp } from "lucide-react";
import { formatEgp } from "@/lib/formatters";
import type { AdminMvpMetrics } from "../types";

interface AdminMetricsPanelProps {
  metrics: AdminMvpMetrics;
}

export function AdminMetricsPanel({ metrics }: AdminMetricsPanelProps) {
  const trackTotal = Math.max(
    1,
    metrics.trackBreakdown.family.count +
      metrics.trackBreakdown.aiMonthly.count +
      metrics.trackBreakdown.aiShortTerm.count
  );

  const tracks = [
    {
      label: "الباقات العائلية",
      count: metrics.trackBreakdown.family.count,
      revenueEgp: metrics.trackBreakdown.family.revenueEgp,
      percent: Math.round(
        (metrics.trackBreakdown.family.count / trackTotal) * 100
      ),
    },
    {
      label: "الذكاء الاصطناعي — شهري",
      count: metrics.trackBreakdown.aiMonthly.count,
      revenueEgp: metrics.trackBreakdown.aiMonthly.revenueEgp,
      percent: Math.round(
        (metrics.trackBreakdown.aiMonthly.count / trackTotal) * 100
      ),
    },
    {
      label: "الإيجار المؤقت للـ AI (3 / 7 أيام)",
      count: metrics.trackBreakdown.aiShortTerm.count,
      revenueEgp: metrics.trackBreakdown.aiShortTerm.revenueEgp,
      percent: Math.round(
        (metrics.trackBreakdown.aiShortTerm.count / trackTotal) * 100
      ),
    },
  ];

  const funnelSteps = [
    { label: "مشاهدة الباقة", value: metrics.funnel.planViewed },
    { label: "بدء الطلب (Checkout)", value: metrics.funnel.checkoutStarted },
    { label: "رفع الإيصال", value: metrics.funnel.receiptUploaded },
    { label: "اشتراك نشط", value: metrics.funnel.activeOrders },
  ];
  const funnelMax = Math.max(1, ...funnelSteps.map((s) => s.value));

  return (
    <section
      aria-label="مؤشرات التحقق من الـ MVP"
      className="grid grid-cols-1 gap-4 md:grid-cols-2"
    >
      {/* 1. Paid Demand & Revenue */}
      <div className="qisma-glass-card flex flex-col gap-4 rounded-(--qisma-radius-lg) p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="m-0 text-base font-bold text-(--ink-primary)">
              1. نية الدفع والإيرادات
            </h2>
            <p className="m-0 mt-0.5 text-xs text-(--ink-muted)">
              الطلبات المؤكدة الدفع أو النشطة فعلياً
            </p>
          </div>
          <span className="inline-flex size-10 items-center justify-center rounded-2xl border border-(--mint-border) bg-(--mint-soft) text-(--qisma-accent)">
            <TrendingUp className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-3.5">
            <span className="text-xs text-(--ink-muted)">الطلبات المؤكدة</span>
            <p
              dir="ltr"
              className="m-0 mt-1 font-[family-name:var(--font-num)] text-2xl font-bold text-(--ink-primary) tabular-nums"
            >
              {metrics.paidOrdersCount}
            </p>
          </div>

          <div className="rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-3.5">
            <span className="text-xs text-(--ink-muted)">الإيرادات</span>
            <p
              dir="ltr"
              className="m-0 mt-1 font-[family-name:var(--font-num)] text-2xl font-bold text-(--ink-primary) tabular-nums"
            >
              {formatEgp(metrics.confirmedRevenueEgp)}{" "}
              <span className="text-xs font-semibold text-(--ink-muted)">
                EGP
              </span>
            </p>
          </div>
        </div>

        <p className="m-0 text-xs text-(--ink-secondary)">
          {metrics.hasCostData
            ? metrics.costedOrdersCount < metrics.paidOrdersCount
              ? `الهامش لـ ${metrics.costedOrdersCount} من أصل ${metrics.paidOrdersCount} طلب مسعّر التكلفة: ${formatEgp(metrics.confirmedMarginEgp)} EGP`
              : `إجمالي الهامش التقديري بعد التكلفة: ${formatEgp(metrics.confirmedMarginEgp)} EGP`
            : "يمكن تسجيل تكلفة المقعد في الباقات لحساب الهامش الصافي تلقائياً."}
        </p>
      </div>

      {/* 2. Track Distribution */}
      <div className="qisma-glass-card flex flex-col gap-4 rounded-(--qisma-radius-lg) p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="m-0 text-base font-bold text-(--ink-primary)">
              2. توزيع الطلب بين المسارات
            </h2>
            <p className="m-0 mt-0.5 text-xs text-(--ink-muted)">
              مقارنة المسار العائلي والـ AI الشهري والإيجار المؤقت
            </p>
          </div>
          <span className="inline-flex size-10 items-center justify-center rounded-2xl border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-primary)">
            <Layers className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {tracks.map((track) => (
            <div key={track.label} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-(--ink-primary)">
                  {track.label}
                </span>
                <span
                  dir="ltr"
                  className="font-[family-name:var(--font-num)] font-bold text-(--ink-secondary) tabular-nums [unicode-bidi:isolate]"
                >
                  {track.count} طلب · {formatEgp(track.revenueEgp)} EGP
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-(--surface-rail)">
                <div
                  className="h-full rounded-full bg-(--qisma-accent) transition-all duration-300"
                  style={{
                    width: `${metrics.paidOrdersCount === 0 ? 0 : Math.max(track.count > 0 ? 6 : 0, track.percent)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Retention & Owner Supply */}
      <div className="qisma-glass-card flex flex-col gap-4 rounded-(--qisma-radius-lg) p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="m-0 text-base font-bold text-(--ink-primary)">
              3. التجديد وجاهزية المُلاك
            </h2>
            <p className="m-0 mt-0.5 text-xs text-(--ink-muted)">
              معدل التجديد وطلبات مشاركة الباقات
            </p>
          </div>
          <span className="inline-flex size-10 items-center justify-center rounded-2xl border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-primary)">
            <Repeat className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-3.5">
            <span className="text-xs text-(--ink-muted)">نسبة التجديد</span>
            <p
              dir="ltr"
              className="m-0 mt-1 font-[family-name:var(--font-num)] text-2xl font-bold text-(--ink-primary) tabular-nums"
            >
              {metrics.renewals.renewalRatePercent}%
            </p>
            <span className="text-[0.72rem] text-(--ink-muted)">
              {metrics.renewals.renewedCustomersCount} من أصل{" "}
              {metrics.renewals.totalActiveCustomersCount} عميل
              {metrics.renewals.renewalOrdersCount > 0
                ? ` · ${metrics.renewals.renewalOrdersCount} طلب تجديد`
                : ""}
            </span>
          </div>

          <div className="rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-3.5">
            <span className="text-xs text-(--ink-muted)">قائمة المُلاك</span>
            <p
              dir="ltr"
              className="m-0 mt-1 font-[family-name:var(--font-num)] text-2xl font-bold text-(--ink-primary) tabular-nums"
            >
              {metrics.waitlist.totalLeads}
            </p>
            <span className="text-[0.72rem] text-(--ink-muted)">
              {metrics.waitlist.totalAvailableSeats} مقعد ·{" "}
              {metrics.waitlist.uncontactedLeads} بانتظار التواصل
            </span>
          </div>
        </div>
      </div>

      {/* 4. Funnel Snapshot */}
      <div className="qisma-glass-card flex flex-col gap-4 rounded-(--qisma-radius-lg) p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="m-0 text-base font-bold text-(--ink-primary)">
              4. مسار التحويل (Funnel)
            </h2>
            <p className="m-0 mt-0.5 text-xs text-(--ink-muted)">
              من استعراض الباقة حتى التفعيل
            </p>
          </div>
          <span className="inline-flex size-10 items-center justify-center rounded-2xl border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-primary)">
            <BarChart3 className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {funnelSteps.map((step) => {
            const pct = Math.round((step.value / funnelMax) * 100);
            return (
              <div key={step.label} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-(--ink-primary)">
                    {step.label}
                  </span>
                  <span
                    dir="ltr"
                    className="font-[family-name:var(--font-num)] font-bold text-(--ink-secondary) tabular-nums"
                  >
                    {step.value}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-(--surface-rail)">
                  <div
                    className="h-full rounded-full bg-(--cta-bg) transition-all duration-300"
                    style={{
                      width: `${step.value > 0 ? Math.max(6, pct) : 0}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
