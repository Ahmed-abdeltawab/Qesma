import type {
  OrderConfirmedBy,
  OrderStatus,
  OwnerListingStatus,
  PaymentMethod,
  PlanTrack,
  TierKey,
} from "@/db/schema";

export type AdminTab = "orders" | "listings" | "metrics";

export type AdminOrderStatusFilter =
  | "all"
  | OrderStatus
  | "in_progress"
  | "expiring_soon";

export interface AdminOrderListItem {
  id: string;
  orderCode: string;
  trackingToken: string;
  status: OrderStatus;
  ownerListingId?: string | null;
  planId: string;
  planSlug: string;
  planName: string;
  planTrack: PlanTrack;
  planIconKey: string;
  tierKey: TierKey;
  tierLabel: string;
  durationDays: number;
  amountEgp: number;
  unitCostEgp: number | null;
  paymentMethod: PaymentMethod;
  customerEmail: string;
  customerWhatsappE164: string | null;
  fulfillmentAccountLabel: string | null;
  adminNote: string | null;
  rejectionReason: string | null;
  renewalOfOrderId: string | null;
  verifiedAt: string | null;
  inviteSentAt: string | null;
  ownerResponseMinutes: number | null;
  confirmedBy: OrderConfirmedBy | null;
  hasInviteProof: boolean;
  activatedAt: string | null;
  expiresAt: string | null;
  rejectedAt: string | null;
  createdAt: string;
  updatedAt: string;
  isExpired: boolean;
  isExpiringSoon: boolean;
}

export interface AdminStatusEventDto {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  createdAt: string;
}

export interface AdminOrderDetail extends AdminOrderListItem {
  renewalOfOrderCode: string | null;
  statusEvents: AdminStatusEventDto[];
  receiptUrl: string;
  inviteProofUrl: string | null;
}

export interface AdminOrdersKpi {
  totalCount: number;
  pendingReviewCount: number;
  inProgressCount: number;
  activeCount: number;
  expiringSoonCount: number;
  expiredActiveCount: number;
  rejectedOrCancelledCount: number;
  paidOrdersCount: number;
  costedOrdersCount: number;
  confirmedRevenueEgp: number;
  confirmedMarginEgp: number;
  hasCostData: boolean;
}

export type AdminListingStatusFilter = "all" | OwnerListingStatus;

export interface AdminOwnerListingItem {
  id: string;
  planId: string;
  planSlug: string;
  planName: string;
  planIconKey: string;
  ownerPayoutPerSeatEgp: number;
  ownerDisplayName: string;
  ownerEmail: string;
  totalSeats: number;
  occupiedSeats: number;
  payoutMethod: PaymentMethod | null;
  payoutAccount: string | null;
  whatsappE164: string;
  notes: string | null;
  status: OwnerListingStatus;
  pausedByAdmin: boolean;
  hasProof: boolean;
  proofUrl: string | null;
  rejectionReason: string | null;
  adminNote: string | null;
  reviewedAt: string | null;
  rejectedAt: string | null;
  createdAt: string;
}

export interface AdminMvpMetrics {
  paidOrdersCount: number;
  costedOrdersCount: number;
  confirmedRevenueEgp: number;
  confirmedMarginEgp: number;
  hasCostData: boolean;
  planBreakdown: Array<{
    planSlug: string;
    planName: string;
    count: number;
    revenueEgp: number;
  }>;
  renewals: {
    renewalOrdersCount: number;
    renewedCustomersCount: number;
    totalActiveCustomersCount: number;
    renewalRatePercent: number;
  };
  funnel: {
    planViewed: number;
    checkoutStarted: number;
    receiptUploaded: number;
    activeOrders: number;
    whatsappClicked: number;
    trackingViewed: number;
  };
}

export interface AdminDashboardPayload {
  orders: AdminOrderListItem[];
  kpi: AdminOrdersKpi;
  ownerListings: AdminOwnerListingItem[];
  metrics: AdminMvpMetrics;
  siteUrl: string;
  fetchedAt: string;
}
