"use client";

import * as React from "react";
import { CalendarClock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatArabicDate } from "../status-meta";

interface SubscriptionCountdownCardProps {
  activatedAt: string | null;
  expiresAt: string;
  durationDays: number;
  initialNowIso: string;
}

function formatRemainingText(remainingMs: number): {
  primary: string;
  secondary: string;
} {
  if (remainingMs <= 0) {
    return {
      primary: "0 يوم",
      secondary: "انتهت مدة الاشتراك",
    };
  }

  const totalMinutes = Math.floor(remainingMs / (60 * 1000));
  const totalHours = Math.floor(totalMinutes / 60);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const minutes = totalMinutes % 60;

  if (days >= 1) {
    return {
      primary: `${days} ${days === 1 ? "يوم" : days === 2 ? "يومان" : days <= 10 ? "أيام" : "يوم"}`,
      secondary: hours > 0 ? `و ${hours} ساعة متبقية` : "متبقية على التجديد",
    };
  }

  if (hours >= 1) {
    return {
      primary: `${hours} ساعة`,
      secondary: minutes > 0 ? `و ${minutes} دقيقة متبقية` : "أقل من يوم متبقٍ",
    };
  }

  return {
    primary: `${Math.max(1, minutes)} دقيقة`,
    secondary: "ينتهي خلال دقائق",
  };
}

export function SubscriptionCountdownCard({
  activatedAt,
  expiresAt,
  durationDays,
  initialNowIso,
}: SubscriptionCountdownCardProps) {
  const [nowMs, setNowMs] = React.useState<number>(() => {
    const parsed = Date.parse(initialNowIso);
    return Number.isNaN(parsed) ? 0 : parsed;
  });

  React.useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      setNowMs(Date.now());
    }, 500);
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);
    return () => {
      window.clearTimeout(syncTimer);
      window.clearInterval(interval);
    };
  }, []);

  const expiresMs = Date.parse(expiresAt);
  if (Number.isNaN(expiresMs)) {
    return null;
  }

  const activatedMs = activatedAt ? Date.parse(activatedAt) : NaN;
  const totalSpanMs =
    !Number.isNaN(activatedMs) && expiresMs > activatedMs
      ? expiresMs - activatedMs
      : Math.max(1, durationDays) * 24 * 60 * 60 * 1000;

  const remainingMs = Math.max(0, expiresMs - nowMs);
  const isExpired = remainingMs <= 0;
  const isExpiringSoon = !isExpired && remainingMs <= 48 * 60 * 60 * 1000;
  const remainingRatio = Math.min(
    100,
    Math.max(0, Math.round((remainingMs / totalSpanMs) * 100))
  );

  const remainingDisplay = formatRemainingText(remainingMs);

  return (
    <div
      className={cn(
        "rounded-(--qisma-radius-md) border p-4",
        isExpired
          ? "border-(--danger-border) bg-(--danger-bg)"
          : isExpiringSoon
            ? "border-(--status-pending-border) bg-(--status-pending-bg)"
            : "border-(--mint-border) bg-(--mint-soft)"
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarClock
            className={cn(
              "size-[18px] shrink-0",
              isExpired
                ? "text-(--danger-ink)"
                : isExpiringSoon
                  ? "text-(--status-pending-ink)"
                  : "text-(--mint-ink)"
            )}
            aria-hidden="true"
          />
          <span className="text-[0.875rem] font-bold text-(--ink-primary)">
            مدة الاشتراك المتبقية
          </span>
        </div>

        <div className="flex items-baseline gap-1.5">
          <span
            className={cn(
              "font-[family-name:var(--font-num)] text-[1.15rem] font-bold tabular-nums",
              isExpired
                ? "text-(--danger-ink)"
                : isExpiringSoon
                  ? "text-(--status-pending-ink)"
                  : "text-(--mint-ink)"
            )}
          >
            {remainingDisplay.primary}
          </span>
          <span className="text-xs font-semibold text-(--ink-secondary)">
            {remainingDisplay.secondary}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div
        role="progressbar"
        aria-label="النسبة المتبقية من مدة الاشتراك"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={remainingRatio}
        className="mb-3 h-2 w-full overflow-hidden rounded-full bg-(--surface-rail)"
      >
        <div
          style={{ width: `${isExpired ? 0 : Math.max(4, remainingRatio)}%` }}
          className={cn(
            "h-full rounded-full transition-[width] duration-500 ease-(--ease-out)",
            isExpired
              ? "bg-(--danger-ink)"
              : isExpiringSoon
                ? "bg-amber-500"
                : "bg-(--accent-bright)"
          )}
        />
      </div>

      <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
        <div className="flex items-center justify-between gap-2 rounded-lg border border-(--border-subtle) bg-(--glass-card-bg) px-3 py-2">
          <span className="text-(--ink-muted)">تاريخ التفعيل</span>
          <span className="font-semibold text-(--ink-primary)">
            {formatArabicDate(activatedAt)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-(--border-subtle) bg-(--glass-card-bg) px-3 py-2">
          <span className="text-(--ink-muted)">تاريخ الانتهاء</span>
          <span className="font-semibold text-(--ink-primary)">
            {formatArabicDate(expiresAt)}
          </span>
        </div>
      </div>
    </div>
  );
}
