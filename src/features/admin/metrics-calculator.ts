import type { OrderStatus } from "@/db/schema";
import type {
  AdminMvpMetrics,
  AdminOrderListItem,
  AdminOrdersKpi,
  AdminWaitlistItem,
} from "./types";

const CONFIRMED_STATUSES = new Set<OrderStatus>([
  "payment_verified",
  "invite_sent",
  "active",
]);

/** Computes live order KPIs from mapped order items (shared between server queries and optimistic client updates). */
export function computeAdminKpi(orders: AdminOrderListItem[]): AdminOrdersKpi {
  let pendingReviewCount = 0;
  let inProgressCount = 0;
  let activeCount = 0;
  let expiringSoonCount = 0;
  let expiredActiveCount = 0;
  let rejectedOrCancelledCount = 0;
  let paidOrdersCount = 0;
  let costedOrdersCount = 0;
  let confirmedRevenueEgp = 0;
  let confirmedMarginEgp = 0;

  for (const item of orders) {
    if (item.status === "pending_review") pendingReviewCount += 1;
    if (item.status === "payment_verified" || item.status === "invite_sent") {
      inProgressCount += 1;
    }
    if (item.status === "active") {
      if (item.isExpired) {
        expiredActiveCount += 1;
      } else {
        activeCount += 1;
        if (item.isExpiringSoon) expiringSoonCount += 1;
      }
    }
    if (item.status === "rejected" || item.status === "cancelled") {
      rejectedOrCancelledCount += 1;
    }

    if (CONFIRMED_STATUSES.has(item.status)) {
      paidOrdersCount += 1;
      confirmedRevenueEgp += item.amountEgp;
      if (item.unitCostEgp !== null) {
        costedOrdersCount += 1;
        confirmedMarginEgp += item.amountEgp - item.unitCostEgp;
      }
    }
  }

  return {
    totalCount: orders.length,
    pendingReviewCount,
    inProgressCount,
    activeCount,
    expiringSoonCount,
    expiredActiveCount,
    rejectedOrCancelledCount,
    paidOrdersCount,
    costedOrdersCount,
    confirmedRevenueEgp,
    confirmedMarginEgp,
    hasCostData: costedOrdersCount > 0,
  };
}

/** Computes the 4 MVP validation metrics from orders, waitlist leads, and funnel counts. */
export function computeAdminMetrics(
  orders: AdminOrderListItem[],
  waitlist: AdminWaitlistItem[],
  funnelEvents: Omit<AdminMvpMetrics["funnel"], "activeOrders">
): AdminMvpMetrics {
  let paidOrdersCount = 0;
  let costedOrdersCount = 0;
  let confirmedRevenueEgp = 0;
  let confirmedMarginEgp = 0;
  let activeOrdersTotal = 0;
  let renewalOrdersCount = 0;

  const activeCustomers = new Set<string>();
  const renewedCustomers = new Set<string>();

  const trackBreakdown = {
    family: { count: 0, revenueEgp: 0 },
    aiMonthly: { count: 0, revenueEgp: 0 },
    aiShortTerm: { count: 0, revenueEgp: 0 },
  };

  for (const item of orders) {
    if (item.status === "active") {
      activeOrdersTotal += 1;
      const customerKey = item.customerWhatsappE164.trim().toLowerCase();
      if (customerKey) {
        activeCustomers.add(customerKey);
        if (item.renewalOfOrderId) {
          renewedCustomers.add(customerKey);
        }
      }
      if (item.renewalOfOrderId) {
        renewalOrdersCount += 1;
      }
    }

    if (CONFIRMED_STATUSES.has(item.status)) {
      paidOrdersCount += 1;
      confirmedRevenueEgp += item.amountEgp;
      if (item.unitCostEgp !== null) {
        costedOrdersCount += 1;
        confirmedMarginEgp += item.amountEgp - item.unitCostEgp;
      }

      if (item.planTrack === "family") {
        trackBreakdown.family.count += 1;
        trackBreakdown.family.revenueEgp += item.amountEgp;
      } else if (item.tierKey === "monthly") {
        trackBreakdown.aiMonthly.count += 1;
        trackBreakdown.aiMonthly.revenueEgp += item.amountEgp;
      } else {
        trackBreakdown.aiShortTerm.count += 1;
        trackBreakdown.aiShortTerm.revenueEgp += item.amountEgp;
      }
    }
  }

  let uncontactedLeads = 0;
  let totalAvailableSeats = 0;
  for (const lead of waitlist) {
    if (!lead.contactedAt) uncontactedLeads += 1;
    totalAvailableSeats += lead.availableSeats;
  }

  const totalActiveCustomersCount = activeCustomers.size;
  const renewedCustomersCount = renewedCustomers.size;
  const renewalRatePercent =
    totalActiveCustomersCount > 0
      ? Math.round((renewedCustomersCount / totalActiveCustomersCount) * 100)
      : 0;

  return {
    paidOrdersCount,
    costedOrdersCount,
    confirmedRevenueEgp,
    confirmedMarginEgp,
    hasCostData: costedOrdersCount > 0,
    trackBreakdown,
    renewals: {
      renewalOrdersCount,
      renewedCustomersCount,
      totalActiveCustomersCount,
      renewalRatePercent,
    },
    funnel: {
      planViewed: funnelEvents.planViewed,
      checkoutStarted: funnelEvents.checkoutStarted,
      receiptUploaded: funnelEvents.receiptUploaded,
      activeOrders: activeOrdersTotal,
      ownerWaitlistSubmitted: funnelEvents.ownerWaitlistSubmitted,
      whatsappClicked: funnelEvents.whatsappClicked,
      trackingViewed: funnelEvents.trackingViewed,
    },
    waitlist: {
      totalLeads: waitlist.length,
      uncontactedLeads,
      totalAvailableSeats,
    },
  };
}
