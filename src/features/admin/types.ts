import type {
  OrderStatus,
  OwnerListingStatus,
  PaymentMethod,
  PlanTrack,
  TierKey,
} from "@/db/schema";

export type AdminTab = "orders" | "waitlist" | "metrics";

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
  customerWhatsappE164: string;
  fulfillmentAccountLabel: string | null;
  adminNote: string | null;
  rejectionReason: string | null;
  renewalOfOrderId: string | null;
  verifiedAt: string | null;
  inviteSentAt: string | null;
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

export interface AdminOwnerListingItem {
  id: string;
  planId: string;
  planSlug: string;
  planName: string;
  ownerDisplayName: string;
  totalSeats: number;
  occupiedSeats: number;
  payoutMethod: PaymentMethod;
  payoutAccount: string;
  whatsappE164: string;
  notes: string | null;
  status: OwnerListingStatus;
  createdAt: string;
}

export interface AdminWaitlistItem {
  id: string;
  serviceName: string;
  availableSeats: number;
  whatsappE164: string;
  notes: string | null;
  contactedAt: string | null;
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
    ownerWaitlistSubmitted: number;
    whatsappClicked: number;
    trackingViewed: number;
  };
  waitlist: {
    totalLeads: number;
    uncontactedLeads: number;
    totalAvailableSeats: number;
  };
}

export interface AdminDashboardPayload {
  orders: AdminOrderListItem[];
  kpi: AdminOrdersKpi;
  ownerListings: AdminOwnerListingItem[];
  waitlist: AdminWaitlistItem[];
  metrics: AdminMvpMetrics;
  siteUrl: string;
  fetchedAt: string;
}
