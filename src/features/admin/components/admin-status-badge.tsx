"use client";

import type { OrderStatus } from "@/db/schema";
import { cn } from "@/lib/utils";
import { ORDER_STATUS_META, type OrderStatusTone } from "../status-transitions";

interface AdminStatusBadgeProps {
  status: OrderStatus;
  isExpired?: boolean;
  isExpiringSoon?: boolean;
  className?: string;
}

const TONE_CLASSES: Record<OrderStatusTone, string> = {
  pending:
    "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)",
  info: "border-(--status-info-border) bg-(--status-info-bg) text-(--status-info-ink)",
  active: "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)",
  danger: "border-(--danger-border) bg-(--danger-bg) text-(--danger-ink)",
  muted:
    "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)",
};

export function AdminStatusBadge({
  status,
  isExpired,
  isExpiringSoon,
  className,
}: AdminStatusBadgeProps) {
  const meta = ORDER_STATUS_META[status];

  if (status === "active" && isExpired) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-(--danger-border) bg-(--danger-bg) px-3 py-1 text-xs font-bold text-(--danger-ink)",
          className
        )}
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        <span>منتهي</span>
      </span>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
          TONE_CLASSES[meta.tone],
          className
        )}
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        <span>{meta.label}</span>
      </span>

      {status === "active" && isExpiringSoon && (
        <span className="inline-flex items-center rounded-full border border-(--status-pending-border) bg-(--status-pending-bg) px-2.5 py-0.5 text-[0.7rem] font-semibold text-(--status-pending-ink)">
          ينتهي قريباً
        </span>
      )}
    </span>
  );
}
