import {
  AlertTriangle,
  Check,
  Clock3,
  MailCheck,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { OrderStatus } from "@/db/schema";
import { cn } from "@/lib/utils";
import { EXPIRED_STATUS_META, TRACKING_STATUS_META } from "../status-meta";

interface TrackingProgressRailProps {
  status: OrderStatus;
  isExpired: boolean;
  rejectionReason: string | null;
}

type StepState = "done" | "current" | "upcoming" | "stopped";

function getStepStates(
  status: OrderStatus,
  isExpired: boolean
): [StepState, StepState, StepState] {
  switch (status) {
    case "pending_review":
    case "payment_verified":
      return ["current", "upcoming", "upcoming"];
    case "invite_sent":
      return ["done", "current", "upcoming"];
    case "active":
      return isExpired
        ? ["done", "done", "done"]
        : ["done", "done", "current"];
    case "rejected":
    case "cancelled":
      return ["stopped", "upcoming", "upcoming"];
  }
}

export function TrackingProgressRail({
  status,
  isExpired,
  rejectionReason,
}: TrackingProgressRailProps) {
  const stepStates = getStepStates(status, isExpired);
  const meta =
    status === "active" && isExpired
      ? EXPIRED_STATUS_META
      : TRACKING_STATUS_META[status];

  const steps = [
    {
      index: 1,
      title:
        status === "payment_verified"
          ? "تم تأكيد التحويل"
          : "قيد المراجعة",
      state: stepStates[0],
    },
    {
      index: 2,
      title: "تم إرسال الدعوة",
      state: stepStates[1],
    },
    {
      index: 3,
      title: isExpired && status === "active" ? "انتهت المدة" : "نشط",
      state: stepStates[2],
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      {/* 3-Step Order Progress Rail */}
      <div
        aria-label="مراحل تنفيذ الطلب"
        className="grid grid-cols-3 gap-2 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-3 md:p-3.5"
      >
        {steps.map((step) => {
          const isDone = step.state === "done";
          const isCurrent = step.state === "current";
          const isStopped = step.state === "stopped";

          return (
            <div
              key={step.index}
              className={cn(
                "flex flex-col items-center gap-1.5 text-center text-[0.76rem] leading-snug md:text-[0.8125rem]",
                isDone || isCurrent
                  ? "font-bold text-(--ink-primary)"
                  : isStopped
                    ? "font-bold text-(--danger-ink)"
                    : "font-medium text-(--ink-muted)"
              )}
            >
              <span
                className={cn(
                  "inline-flex size-7 items-center justify-center rounded-full border font-[family-name:var(--font-num)] text-xs font-bold transition-colors",
                  isDone &&
                    "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)",
                  isCurrent &&
                    "border-(--qisma-accent) bg-(--cta-bg) text-(--cta-ink) shadow-[0_0_0_3px_var(--mint-soft)]",
                  isStopped &&
                    "border-(--danger-border) bg-(--danger-bg) text-(--danger-ink)",
                  step.state === "upcoming" &&
                    "border-(--border-subtle) bg-(--surface-rail) text-(--ink-muted)"
                )}
              >
                {isDone ? (
                  <Check className="size-3.5" strokeWidth={2.6} aria-hidden="true" />
                ) : isStopped ? (
                  <XCircle className="size-3.5" strokeWidth={2.4} aria-hidden="true" />
                ) : (
                  step.index
                )}
              </span>

              <span>{step.title}</span>

              {step.index === 1 && status === "payment_verified" && (
                <span className="rounded-full border border-(--status-info-border) bg-(--status-info-bg) px-2 py-0.5 text-[0.68rem] font-semibold text-(--status-info-ink)">
                  الدفع مؤكد ✓
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Contextual Guidance Callout */}
      <div
        className={cn(
          "flex items-start gap-2.5 rounded-(--qisma-radius-md) border px-3.5 py-3 text-[0.84rem] leading-relaxed",
          status === "invite_sent"
            ? "border-(--status-info-border) bg-(--status-info-bg) text-(--ink-primary)"
            : status === "rejected" || (status === "active" && isExpired)
              ? "border-(--danger-border) bg-(--danger-bg) text-(--ink-primary)"
              : status === "active"
                ? "border-(--mint-border) bg-(--mint-soft) text-(--ink-primary)"
                : "border-(--border-subtle) bg-(--surface-rail) text-(--ink-secondary)"
        )}
      >
        <span className="mt-0.5 shrink-0">
          {status === "invite_sent" ? (
            <MailCheck
              className="size-[18px] text-(--status-info-ink)"
              aria-hidden="true"
            />
          ) : status === "rejected" ? (
            <AlertTriangle
              className="size-[18px] text-(--danger-ink)"
              aria-hidden="true"
            />
          ) : status === "active" && !isExpired ? (
            <ShieldCheck
              className="size-[18px] text-(--qisma-accent)"
              aria-hidden="true"
            />
          ) : (
            <Clock3
              className="size-[18px] text-(--ink-muted)"
              aria-hidden="true"
            />
          )}
        </span>

        <div className="min-w-0 space-y-1">
          <p className="m-0 font-bold text-(--ink-primary)">{meta.headline}</p>
          <p className="m-0 text-(--ink-secondary)">{meta.guidance}</p>

          {status === "rejected" && rejectionReason && (
            <p className="mt-1.5 mb-0 rounded-lg border border-(--danger-border) bg-(--glass-card-bg) px-3 py-2 text-[0.82rem] font-semibold text-(--danger-ink)">
              سبب الرفض: {rejectionReason}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
