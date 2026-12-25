import type { OrderStatus, PaymentMethod, TierKey } from "@/db/schema";

export type TrackingStatusTone =
  | "pending"
  | "info"
  | "active"
  | "warning"
  | "danger"
  | "muted";

export interface TrackedOrderEventDto {
  id: string;
  toStatus: OrderStatus;
  createdAt: string;
}

export interface TrackedOrderSummaryDto {
  orderCode: string;
  trackingToken: string;
  status: OrderStatus;
  planSlug: string;
  planName: string;
  planIconKey: string;
  planIsActive: boolean;
  tierKey: TierKey | null;
  tierLabel: string;
  durationDays: number;
  amountEgp: number;
  maskedEmail: string;
  activatedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  isExpired: boolean;
  isExpiringSoon: boolean;
}

export interface TrackedOrderDetailDto extends TrackedOrderSummaryDto {
  paymentMethod: PaymentMethod;
  maskedPhone: string | null;
  rejectionReason: string | null;
  hasInviteProof: boolean;
  verifiedAt: string | null;
  inviteSentAt: string | null;
  rejectedAt: string | null;
  updatedAt: string;
  statusEvents: TrackedOrderEventDto[];
}

export type SubscriberConfirmState = "can_confirm" | "needs_login" | "none";

export type LookupOrderActionState =
  | {
      ok: true;
      primaryOrder: TrackedOrderSummaryDto;
      relatedOrders: TrackedOrderSummaryDto[];
    }
  | {
      ok: false;
      error: string;
      code:
        | "VALIDATION_ERROR"
        | "NOT_FOUND"
        | "RATE_LIMITED"
        | "INTERNAL_ERROR";
      fieldErrors?: {
        orderCode?: string;
        customerPhone?: string;
      };
    };
