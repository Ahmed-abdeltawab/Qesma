"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { computeAdminKpi, computeAdminMetrics } from "../metrics-calculator";
import type {
  AdminDashboardPayload,
  AdminOrderDetail,
  AdminOrderListItem,
  AdminOrderStatusFilter,
  AdminOwnerListingItem,
  AdminTab,
} from "../types";
import { AdminKpiStrip } from "./admin-kpi-strip";
import { AdminListingsPanel } from "./admin-listings-panel";
import { AdminMetricsPanel } from "./admin-metrics-panel";
import { AdminNav } from "./admin-nav";
import { AdminOrderSheet } from "./admin-order-sheet";
import { AdminOrdersPanel } from "./admin-orders-panel";

interface AdminDashboardShellProps {
  initialData: AdminDashboardPayload;
}

const VALID_TABS: AdminTab[] = ["orders", "listings", "metrics"];
const VALID_STATUS_FILTERS: AdminOrderStatusFilter[] = [
  "all",
  "pending_review",
  "in_progress",
  "payment_verified",
  "invite_sent",
  "active",
  "expiring_soon",
  "rejected",
  "cancelled",
];
const ADMIN_QUERY_EVENT = "qisma-admin-query-change";

function subscribeAdminQuery(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", callback);
  window.addEventListener(ADMIN_QUERY_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(ADMIN_QUERY_EVENT, callback);
  };
}

function getAdminQuerySnapshot(): string {
  if (typeof window === "undefined") return "orders|all";
  const params = new URLSearchParams(window.location.search);
  const tabParam = params.get("tab");
  const statusParam = params.get("status");
  const tab: AdminTab =
    tabParam && VALID_TABS.includes(tabParam as AdminTab)
      ? (tabParam as AdminTab)
      : "orders";
  const status: AdminOrderStatusFilter =
    statusParam &&
    VALID_STATUS_FILTERS.includes(statusParam as AdminOrderStatusFilter)
      ? (statusParam as AdminOrderStatusFilter)
      : "all";
  return `${tab}|${status}`;
}

function getServerAdminQuerySnapshot(): string {
  return "orders|all";
}

function toListItem(detail: AdminOrderDetail): AdminOrderListItem {
  return {
    id: detail.id,
    orderCode: detail.orderCode,
    trackingToken: detail.trackingToken,
    status: detail.status,
    ownerListingId: detail.ownerListingId,
    planId: detail.planId,
    planSlug: detail.planSlug,
    planName: detail.planName,
    planTrack: detail.planTrack,
    planIconKey: detail.planIconKey,
    tierKey: detail.tierKey,
    tierLabel: detail.tierLabel,
    durationDays: detail.durationDays,
    amountEgp: detail.amountEgp,
    unitCostEgp: detail.unitCostEgp,
    paymentMethod: detail.paymentMethod,
    customerEmail: detail.customerEmail,
    customerWhatsappE164: detail.customerWhatsappE164,
    fulfillmentAccountLabel: detail.fulfillmentAccountLabel,
    adminNote: detail.adminNote,
    rejectionReason: detail.rejectionReason,
    renewalOfOrderId: detail.renewalOfOrderId,
    verifiedAt: detail.verifiedAt,
    inviteSentAt: detail.inviteSentAt,
    ownerResponseMinutes: detail.ownerResponseMinutes,
    confirmedBy: detail.confirmedBy,
    hasInviteProof: detail.hasInviteProof,
    activatedAt: detail.activatedAt,
    expiresAt: detail.expiresAt,
    rejectedAt: detail.rejectedAt,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
    isExpired: detail.isExpired,
    isExpiringSoon: detail.isExpiringSoon,
  };
}

export function AdminDashboardShell({ initialData }: AdminDashboardShellProps) {
  const router = useRouter();
  const [isPendingRefresh, startTransition] = React.useTransition();

  const [orderOverrides, setOrderOverrides] = React.useState<
    Record<string, { fetchedAt: string; item: AdminOrderListItem }>
  >({});
  const [listingOverrides, setListingOverrides] = React.useState<
    Record<string, { fetchedAt: string; item: AdminOwnerListingItem }>
  >({});

  const ownerListings = React.useMemo(
    () =>
      initialData.ownerListings.map((item) => {
        const override = listingOverrides[item.id];
        return override && override.fetchedAt === initialData.fetchedAt
          ? override.item
          : item;
      }),
    [initialData.ownerListings, initialData.fetchedAt, listingOverrides]
  );

  const orders = React.useMemo(
    () =>
      initialData.orders.map((item) => {
        const override = orderOverrides[item.id];
        return override && override.fetchedAt === initialData.fetchedAt
          ? override.item
          : item;
      }),
    [initialData.orders, initialData.fetchedAt, orderOverrides]
  );

  const queryKey = React.useSyncExternalStore(
    subscribeAdminQuery,
    getAdminQuerySnapshot,
    getServerAdminQuerySnapshot
  );
  const [activeTab, statusFilter] = queryKey.split("|") as [
    AdminTab,
    AdminOrderStatusFilter,
  ];
  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(
    null
  );

  const syncQuery = React.useCallback(
    (nextTab: AdminTab, nextStatus: AdminOrderStatusFilter) => {
      if (typeof window === "undefined") return;
      try {
        const nextUrl = new URL(window.location.href);
        if (nextTab === "orders") {
          nextUrl.searchParams.delete("tab");
        } else {
          nextUrl.searchParams.set("tab", nextTab);
        }
        if (nextStatus === "all" || nextTab !== "orders") {
          nextUrl.searchParams.delete("status");
        } else {
          nextUrl.searchParams.set("status", nextStatus);
        }
        window.history.replaceState({}, "", nextUrl.toString());
        window.dispatchEvent(new Event(ADMIN_QUERY_EVENT));
      } catch {
        // Ignore history errors in restricted contexts
      }
    },
    []
  );

  const handleTabChange = React.useCallback(
    (nextTab: AdminTab) => {
      syncQuery(nextTab, statusFilter);
    },
    [statusFilter, syncQuery]
  );

  const handleStatusFilterChange = React.useCallback(
    (nextStatus: AdminOrderStatusFilter) => {
      syncQuery(activeTab, nextStatus);
    },
    [activeTab, syncQuery]
  );

  const selectedOrder = React.useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const handleRefresh = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  const handleOrderUpdated = (updated: AdminOrderDetail) => {
    const nextItem = toListItem(updated);
    setOrderOverrides((prev) => ({
      ...prev,
      [nextItem.id]: { fetchedAt: initialData.fetchedAt, item: nextItem },
    }));
    startTransition(() => {
      router.refresh();
    });
  };

  const handleListingUpdated = (updated: AdminOwnerListingItem) => {
    setListingOverrides((prev) => ({
      ...prev,
      [updated.id]: { fetchedAt: initialData.fetchedAt, item: updated },
    }));
    startTransition(() => {
      router.refresh();
    });
  };

  const kpi = React.useMemo(() => computeAdminKpi(orders), [orders]);
  const metrics = React.useMemo(
    () => computeAdminMetrics(orders, initialData.metrics.funnel),
    [orders, initialData.metrics.funnel]
  );

  const pendingCount = kpi.pendingReviewCount;
  const pendingListingsCount = ownerListings.filter(
    (l) => l.status === "pending_review"
  ).length;

  return (
    <>
      <AdminNav
        activeTab={activeTab}
        onTabChange={handleTabChange}
        pendingCount={pendingCount}
        pendingListingsCount={pendingListingsCount}
        isRefreshing={isPendingRefresh}
        onRefresh={handleRefresh}
      />

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-5 px-4 pt-5 pb-14 md:px-6 md:pt-7"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="m-0 text-xl font-bold text-(--ink-primary) md:text-2xl">
              {activeTab === "orders"
                ? "إدارة الطلبات"
                : activeTab === "listings"
                  ? "عروض المُلاك"
                  : "ملخص مؤشرات الـ MVP"}
            </h1>
            <p className="m-0 mt-1 text-sm text-(--ink-muted)">
              {activeTab === "orders"
                ? "راجع إيصالات التحويل، أرسل الدعوات، وتابع الاشتراكات النشطة."
                : activeTab === "listings"
                  ? "راجع إثباتات الاشتراك ووافق على عروض المُلاك أو ارفضها مع ذكر السبب."
                  : "متابعة حية لأداء الباقات، التجديد، ومسار التحويل."}
            </p>
          </div>
        </div>

        {activeTab === "orders" && (
          <>
            <AdminKpiStrip
              kpi={kpi}
              activeFilter={statusFilter}
              onSelectFilter={handleStatusFilterChange}
            />
            <AdminOrdersPanel
              orders={orders}
              fetchedAt={initialData.fetchedAt}
              statusFilter={statusFilter}
              onStatusFilterChange={handleStatusFilterChange}
              onSelectOrder={(orderId) => setSelectedOrderId(orderId)}
            />
          </>
        )}

        {activeTab === "listings" && (
          <AdminListingsPanel
            ownerListings={ownerListings}
            onListingUpdated={handleListingUpdated}
          />
        )}

        {activeTab === "metrics" && <AdminMetricsPanel metrics={metrics} />}
      </main>

      <AdminOrderSheet
        order={selectedOrder}
        siteUrl={initialData.siteUrl}
        open={Boolean(selectedOrder)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setSelectedOrderId(null);
        }}
        onOrderUpdated={handleOrderUpdated}
      />
    </>
  );
}
