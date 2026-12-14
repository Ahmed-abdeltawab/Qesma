"use client";

import * as React from "react";
import { Check, MessageCircle, Users } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toggleWaitlistContactedAction } from "../actions";
import type { AdminWaitlistItem } from "../types";
import { buildWaitlistWhatsAppUrl } from "../whatsapp-templates";

interface AdminWaitlistPanelProps {
  items: AdminWaitlistItem[];
  onUpdated: (id: string, contactedAt: string | null) => void;
}

function formatDateArabic(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatArabicSeats(count: number): string {
  if (count === 1) return "مقعد واحد";
  if (count === 2) return "مقعدان";
  if (count >= 3 && count <= 10) return `${count} مقاعد`;
  return `${count} مقعد`;
}

export function AdminWaitlistPanel({
  items,
  onUpdated,
}: AdminWaitlistPanelProps) {
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const handleToggleContacted = async (item: AdminWaitlistItem) => {
    setBusyId(item.id);
    try {
      const nextContacted = !item.contactedAt;
      const result = await toggleWaitlistContactedAction({
        id: item.id,
        contacted: nextContacted,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      onUpdated(result.id, result.contactedAt);
      toast.success(
        nextContacted
          ? "تم تسجيل التواصل مع صاحب الباقة"
          : "تمت إعادة السجل إلى قائمة الانتظار"
      );
    } finally {
      setBusyId(null);
    }
  };

  if (items.length === 0) {
    return (
      <section aria-label="قائمة انتظار الملاك">
        <div className="qisma-glass-card flex flex-col items-center gap-2 rounded-(--qisma-radius-lg) px-6 py-12 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)">
            <Users className="size-6" aria-hidden="true" />
          </span>
          <h2 className="m-0 text-base font-bold text-(--ink-primary)">
            لا توجد تسجيلات في قائمة المُلاك بعد
          </h2>
          <p className="m-0 text-sm text-(--ink-muted)">
            ستظهر هنا بيانات أصحاب الباقات المسجلين عبر نموذج «شارك باقتك واكسب».
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="قائمة انتظار الملاك"
      className="flex flex-col gap-3"
    >
      <div className="qisma-glass-card hidden overflow-hidden rounded-(--qisma-radius-lg) md:block">
        <table className="w-full border-collapse text-start text-sm">
          <thead>
            <tr className="border-b border-(--border-subtle) bg-(--surface-rail) text-xs font-semibold text-(--ink-muted)">
              <th className="px-4 py-3.5 text-start">الخدمة</th>
              <th className="px-4 py-3.5 text-start">المقاعد المتاحة</th>
              <th className="px-4 py-3.5 text-start">رقم الواتساب</th>
              <th className="px-4 py-3.5 text-start">ملاحظات</th>
              <th className="px-4 py-3.5 text-start">الحالة</th>
              <th className="px-4 py-3.5 text-end">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-(--border-subtle)">
            {items.map((item) => {
              const contacted = Boolean(item.contactedAt);
              const isBusy = busyId === item.id;
              return (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-(--surface-subtle)"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex flex-col">
                      <span className="font-bold text-(--ink-primary)">
                        {item.serviceName}
                      </span>
                      <span className="text-xs text-(--ink-muted)">
                        {formatDateArabic(item.createdAt)}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3 py-1 text-xs font-bold text-(--ink-primary) tabular-nums">
                      {formatArabicSeats(item.availableSeats)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      dir="ltr"
                      className="font-[family-name:var(--font-num)] text-xs font-semibold text-(--ink-primary) [unicode-bidi:isolate]"
                    >
                      {item.whatsappE164}
                    </span>
                  </td>
                  <td className="max-w-[260px] px-4 py-3.5 text-xs text-(--ink-secondary)">
                    {item.notes || "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
                        contacted
                          ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                          : "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-current"
                      />
                      <span>{contacted ? "تم التواصل" : "بانتظار التواصل"}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-end">
                    <div className="inline-flex items-center gap-2">
                      <a
                        href={buildWaitlistWhatsAppUrl(item)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-(--mint-border) bg-(--mint-soft) px-3 text-xs font-bold text-(--mint-ink) transition-colors hover:border-(--qisma-accent)"
                      >
                        <MessageCircle className="size-3.5" aria-hidden="true" />
                        <span>واتساب</span>
                      </a>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleContacted(item)}
                        className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-3 text-xs font-semibold text-(--ink-primary) hover:border-(--border-strong) disabled:opacity-60"
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                        <span>{contacted ? "تراجع" : "تم التواصل"}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="flex flex-col gap-3 md:hidden">
        {items.map((item) => {
          const contacted = Boolean(item.contactedAt);
          const isBusy = busyId === item.id;
          return (
            <div
              key={item.id}
              className="qisma-glass-card flex flex-col gap-3 rounded-(--qisma-radius-md) p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="m-0 text-sm font-bold text-(--ink-primary)">
                    {item.serviceName}
                  </h3>
                  <p className="m-0 text-xs text-(--ink-muted)">
                    {formatArabicSeats(item.availableSeats)} متاح ·{" "}
                    {formatDateArabic(item.createdAt)}
                  </p>
                  <span
                    dir="ltr"
                    className="mt-1 inline-block font-[family-name:var(--font-num)] text-xs font-semibold text-(--ink-secondary) [unicode-bidi:isolate]"
                  >
                    {item.whatsappE164}
                  </span>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.72rem] font-bold",
                    contacted
                      ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                      : "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)"
                  )}
                >
                  {contacted ? "تم التواصل" : "جديد"}
                </span>
              </div>

              {item.notes && (
                <p className="m-0 rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-subtle) p-2.5 text-xs text-(--ink-secondary)">
                  {item.notes}
                </p>
              )}

              <div className="flex items-center gap-2">
                <a
                  href={buildWaitlistWhatsAppUrl(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="qisma-btn-primary min-h-10 flex-1 text-xs font-bold"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  <span>مراسلة واتساب</span>
                </a>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleToggleContacted(item)}
                  className="qisma-btn-ghost min-h-10 px-4 text-xs disabled:opacity-60"
                >
                  {contacted ? "تراجع" : "تم التواصل"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
