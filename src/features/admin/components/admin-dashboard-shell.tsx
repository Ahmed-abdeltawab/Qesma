"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { computeAdminKpi, computeAdminMetrics } from "../metrics-calculator";
import type {
  AdminDashboardPayload,
  AdminOrderDetail,
  AdminOrderListItem,
  AdminOrderStatusFilter,
  AdminTab,
} from "../types";
import { AdminKpiStrip } from "./admin-kpi-strip";
import { AdminMetricsPanel } from "./admin-metrics-panel";
import { AdminNav } from "./admin-nav";
import { AdminOrderSheet } from "./admin-order-sheet";
import { AdminOrdersPanel } from "./admin-orders-panel";
import { AdminWaitlistPanel } from "./admin-waitlist-panel";

interface AdminDashboardShellProps {
  initialData: AdminDashboardPayload;
}

function toListItem(detail: AdminOrderDetail): AdminOrderListItem {
  return {
    id: detail.id,
    orderCode: detail.orderCode,
    trackingToken: detail.trackingToken,
    status: detail.status,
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
  const [waitlistOverrides, setWaitlistOverrides] = React.useState<
    Record<string, { fetchedAt: string; contactedAt: string | null }>
  >({});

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

  const waitlist = React.useMemo(
    () =>
      initialData.waitlist.map((item) => {
        const override = waitlistOverrides[item.id];
        return override && override.fetchedAt === initialData.fetchedAt
          ? { ...item, contactedAt: override.contactedAt }
          : item;
      }),
    [initialData.waitlist, initialData.fetchedAt, waitlistOverrides]
  );

  const [activeTab, setActiveTab] = React.useState<AdminTab>("orders");
  const [statusFilter, setStatusFilter] =
    React.useState<AdminOrderStatusFilter>("all");
  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(
    null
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

  const handleWaitlistUpdated = (id: string, contactedAt: string | null) => {
    setWaitlistOverrides((prev) => ({
      ...prev,
      [id]: { fetchedAt: initialData.fetchedAt, contactedAt },
    }));
    startTransition(() => {
      router.refresh();
    });
  };

  const kpi = React.useMemo(() => computeAdminKpi(orders), [orders]);
  const metrics = React.useMemo(
    () => computeAdminMetrics(orders, waitlist, initialData.metrics.funnel),
    [orders, waitlist, initialData.metrics.funnel]
  );

  const pendingCount = kpi.pendingReviewCount;

  const uncontactedWaitlistCount = metrics.waitlist.uncontactedLeads;

  return (
    <>
      <AdminNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        pendingCount={pendingCount}
        uncontactedWaitlistCount={uncontactedWaitlistCount}
        isRefreshing={isPendingRefresh}
        onRefresh={handleRefresh}
      />

      <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-5 px-4 pt-5 pb-14 md:px-6 md:pt-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="m-0 text-xl font-bold text-(--ink-primary) md:text-2xl">
              {activeTab === "orders"
                ? "إدارة الطلبات"
                : activeTab === "waitlist"
                  ? "قائمة انتظار المُلاك"
                  : "ملخص مؤشرات الـ MVP"}
            </h1>
            <p className="m-0 mt-1 text-sm text-(--ink-muted)">
              {activeTab === "orders"
                ? "راجع إيصالات التحويل، أرسل الدعوات، وتابع الاشتراكات النشطة."
                : activeTab === "waitlist"
                  ? "تواصل مع أصحاب الباقات العائلية الراغبين في مشاركة مقاعدهم."
                  : "متابعة حية لأداء المسارات، التجديد، ومسار التحويل."}
            </p>
          </div>
        </div>

        {activeTab === "orders" && (
          <>
            <AdminKpiStrip
              kpi={kpi}
              activeFilter={statusFilter}
              onSelectFilter={setStatusFilter}
            />
            <AdminOrdersPanel
              orders={orders}
              fetchedAt={initialData.fetchedAt}
              siteUrl={initialData.siteUrl}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              onSelectOrder={(orderId) => setSelectedOrderId(orderId)}
            />
          </>
        )}

        {activeTab === "waitlist" && (
          <AdminWaitlistPanel
            items={waitlist}
            onUpdated={handleWaitlistUpdated}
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
