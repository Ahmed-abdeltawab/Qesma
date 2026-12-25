import type { OrderStatus } from "@/db/schema";
import { computeSubscriptionExpiresAt } from "@/lib/formatters";

export type OrderStatusTone = "pending" | "info" | "active" | "danger" | "muted";

export interface OrderStatusMeta {
  label: string;
  actionLabel: string;
  tone: OrderStatusTone;
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  pending_review: {
    label: "قيد المراجعة",
    actionLabel: "إعادة للمراجعة",
    tone: "pending",
  },
  payment_verified: {
    label: "تم التحقق من الدفع",
    actionLabel: "تأكيد الدفع",
    tone: "info",
  },
  invite_sent: {
    label: "تم إرسال الدعوة",
    actionLabel: "تم إرسال الدعوة",
    tone: "info",
  },
  active: {
    label: "نشط",
    actionLabel: "تفعيل الاشتراك",
    tone: "active",
  },
  rejected: {
    label: "مرفوض",
    actionLabel: "رفض الطلب",
    tone: "danger",
  },
  cancelled: {
    label: "ملغي",
    actionLabel: "إلغاء الطلب",
    tone: "muted",
  },
};

export const ALLOWED_STATUS_TRANSITIONS: Record<
  OrderStatus,
  readonly OrderStatus[]
> = {
  pending_review: [
    "payment_verified",
    "invite_sent",
    "active",
    "rejected",
    "cancelled",
  ],
  payment_verified: ["invite_sent", "active", "rejected", "cancelled"],
  invite_sent: ["active", "rejected", "cancelled"],
  active: ["cancelled"],
  rejected: ["pending_review", "cancelled"],
  cancelled: ["pending_review"],
};

export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus
): boolean {
  if (from === to) return false;
  return ALLOWED_STATUS_TRANSITIONS[from].includes(to);
}

export const REJECTION_REASON_PRESETS = [
  "لم يصل التحويل حتى الآن",
  "صورة الإيصال غير واضحة",
  "المبلغ المحوّل غير مطابق لسعر الباقة",
  "تعذر إرسال الدعوة لهذا الإيميل",
] as const;

export function computeDefaultExpiresAt(
  activatedAt: Date,
  durationDays: number
): Date {
  return computeSubscriptionExpiresAt(activatedAt, durationDays);
}
