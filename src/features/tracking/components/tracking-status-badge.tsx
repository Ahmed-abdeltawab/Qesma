import type { OrderStatus } from "@/db/schema";
import { cn } from "@/lib/utils";
import { EXPIRED_STATUS_META, TRACKING_STATUS_META } from "../status-meta";
import type { TrackingStatusTone } from "../types";

interface TrackingStatusBadgeProps {
  status: OrderStatus;
  isExpired?: boolean;
  isExpiringSoon?: boolean;
  className?: string;
}

const TONE_CLASSES: Record<TrackingStatusTone, string> = {
  pending:
    "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)",
  info: "border-(--status-info-border) bg-(--status-info-bg) text-(--status-info-ink)",
  active: "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)",
  warning:
    "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)",
  danger: "border-(--danger-border) bg-(--danger-bg) text-(--danger-ink)",
  muted:
    "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)",
};

export function TrackingStatusBadge({
  status,
  isExpired,
  isExpiringSoon,
  className,
}: TrackingStatusBadgeProps) {
  if (status === "active" && isExpired) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.8125rem] font-bold whitespace-nowrap",
          TONE_CLASSES[EXPIRED_STATUS_META.tone],
          className
        )}
      >
        <span aria-hidden="true" className="size-[7px] rounded-full bg-current" />
        <span>{EXPIRED_STATUS_META.label}</span>
      </span>
    );
  }

  const meta = TRACKING_STATUS_META[status];
  const isInProgress =
    status === "pending_review" ||
    status === "payment_verified" ||
    status === "invite_sent";

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.8125rem] font-bold whitespace-nowrap",
          TONE_CLASSES[meta.tone],
          className
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "size-[7px] rounded-full bg-current",
            isInProgress && "animate-pulse"
          )}
        />
        <span>{meta.label}</span>
      </span>

      {status === "active" && isExpiringSoon && (
        <span className="inline-flex items-center rounded-full border border-(--status-pending-border) bg-(--status-pending-bg) px-2.5 py-1 text-xs font-bold whitespace-nowrap text-(--status-pending-ink)">
          ينتهي قريباً
        </span>
      )}
    </span>
  );
}
