"use client";

import * as React from "react";
import {
  Copy,
  Inbox,
  MessageCircle,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ServiceIcon } from "@/components/shared/service-icon";
import { copyToClipboard } from "@/lib/clipboard";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  AdminOrderListItem,
  AdminOrderStatusFilter,
  AdminTrackFilter,
} from "../types";
import {
  type OrderWhatsAppTemplateKind,
  buildOrderWhatsAppUrl,
} from "../whatsapp-templates";
import { AdminStatusBadge } from "./admin-status-badge";

interface AdminOrdersPanelProps {
  orders: AdminOrderListItem[];
  fetchedAt: string;
  siteUrl: string;
  statusFilter: AdminOrderStatusFilter;
  onStatusFilterChange: (filter: AdminOrderStatusFilter) => void;
  onSelectOrder: (orderId: string) => void;
}

const STATUS_FILTER_PILLS: {
  id: AdminOrderStatusFilter;
  label: string;
}[] = [
  { id: "all", label: "الكل" },
  { id: "pending_review", label: "قيد المراجعة" },
  { id: "in_progress", label: "قيد التفعيل" },
  { id: "payment_verified", label: "تم التحقق" },
  { id: "invite_sent", label: "تم إرسال الدعوة" },
  { id: "active", label: "نشط" },
  { id: "expiring_soon", label: "قرب الانتهاء" },
  { id: "rejected", label: "مرفوض" },
  { id: "cancelled", label: "ملغي" },
];

const TRACK_FILTER_PILLS: {
  id: AdminTrackFilter;
  label: string;
}[] = [
  { id: "all", label: "كل المسارات" },
  { id: "family", label: "عائلي" },
  { id: "ai", label: "ذكاء اصطناعي" },
];

function formatRelativeOrDate(isoString: string, referenceNowMs: number): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const diffMinutes = Math.max(
    0,
    Math.floor((referenceNowMs - date.getTime()) / 60000)
  );
  if (diffMinutes < 1) return "الآن";
  if (diffMinutes < 60) return `منذ ${diffMinutes} د`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `منذ ${diffHours} س`;
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "short",
  }).format(date);
}

function resolveQuickWhatsAppKind(
  order: AdminOrderListItem
): OrderWhatsAppTemplateKind {
  if (order.status === "invite_sent") return "invite_sent";
  if (order.status === "active") {
    return order.isExpiringSoon || order.isExpired
      ? "renewal_reminder"
      : "active";
  }
  if (order.status === "rejected") return "rejected";
  return "general";
}

export function AdminOrdersPanel({
  orders,
  fetchedAt,
  siteUrl,
  statusFilter,
  onStatusFilterChange,
  onSelectOrder,
}: AdminOrdersPanelProps) {
  const [trackFilter, setTrackFilter] = React.useState<AdminTrackFilter>("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const referenceNowMs = React.useMemo(() => {
    const ms = new Date(fetchedAt).getTime();
    return Number.isNaN(ms) ? 0 : ms;
  }, [fetchedAt]);

  const filteredOrders = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return orders.filter((order) => {
      if (statusFilter === "in_progress") {
        if (
          order.status !== "payment_verified" &&
          order.status !== "invite_sent"
        ) {
          return false;
        }
      } else if (statusFilter === "expiring_soon") {
        if (!order.isExpiringSoon) return false;
      } else if (statusFilter !== "all" && order.status !== statusFilter) {
        return false;
      }

      if (trackFilter !== "all" && order.planTrack !== trackFilter) {
        return false;
      }

      if (!q) return true;

      return (
        order.orderCode.toLowerCase().includes(q) ||
        order.customerEmail.toLowerCase().includes(q) ||
        order.customerWhatsappE164.toLowerCase().includes(q) ||
        order.planName.toLowerCase().includes(q) ||
        order.tierLabel.toLowerCase().includes(q) ||
        (order.fulfillmentAccountLabel?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [orders, statusFilter, trackFilter, searchQuery]);

  const handleCopyEmail = async (
    event: React.MouseEvent,
    email: string
  ) => {
    event.stopPropagation();
    const ok = await copyToClipboard(email);
    if (ok) {
      toast.success(`تم نسخ الإيميل: ${email}`);
    }
  };

  const handleRowKeyDown = (
    event: React.KeyboardEvent<HTMLElement>,
    orderId: string
  ) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectOrder(orderId);
    }
  };

  return (
    <section aria-label="قائمة الطلبات" className="flex flex-col gap-4">
      <div className="qisma-glass-card flex flex-col gap-3 rounded-(--qisma-radius-lg) p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-(--ink-muted)"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="بحث في الطلبات"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بكود الطلب، الإيميل، الواتساب أو الباقة…"
              className="qisma-input min-h-11 rounded-full ps-10 pe-10"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="مسح البحث"
                className="absolute end-2 top-1/2 inline-flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-(--ink-muted) hover:text-(--ink-primary)"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 self-start rounded-full border border-(--border-subtle) bg-(--surface-rail) p-1 md:self-auto">
            <SlidersHorizontal
              className="ms-2 size-3.5 text-(--ink-muted)"
              aria-hidden="true"
            />
            {TRACK_FILTER_PILLS.map((pill) => (
              <button
                key={pill.id}
                type="button"
                aria-pressed={trackFilter === pill.id}
                onClick={() => setTrackFilter(pill.id)}
                className={cn(
                  "min-h-9 cursor-pointer rounded-full px-3 text-xs font-semibold transition-colors",
                  trackFilter === pill.id
                    ? "bg-(--surface-pill-active) text-(--ink-primary) shadow-[0_1px_4px_rgba(7,38,34,0.1)]"
                    : "text-(--ink-muted) hover:text-(--ink-primary)"
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTER_PILLS.map((pill) => {
            const isActive = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onStatusFilterChange(pill.id)}
                className={cn(
                  "min-h-9 cursor-pointer rounded-full border px-3.5 text-xs font-semibold transition-colors",
                  isActive
                    ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                    : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-secondary) hover:border-(--border-strong) hover:text-(--ink-primary)"
                )}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="qisma-glass-card flex flex-col items-center gap-2 rounded-(--qisma-radius-lg) px-6 py-12 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)">
            <Inbox className="size-6" aria-hidden="true" />
          </span>
          <h2 className="m-0 text-base font-bold text-(--ink-primary)">
            لا توجد طلبات مطابقة
          </h2>
          <p className="m-0 text-sm text-(--ink-muted)">
            {orders.length === 0
              ? "ستظهر الطلبات الجديدة هنا فور إرسالها من صفحة الدفع."
              : "جرّب تغيير الفلتر أو مسح نص البحث."}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="qisma-glass-card hidden overflow-hidden rounded-(--qisma-radius-lg) md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-(--border-subtle) bg-(--surface-rail) text-xs font-semibold text-(--ink-muted)">
                    <th className="px-4 py-3.5 text-start">الطلب</th>
                    <th className="px-4 py-3.5 text-start">الباقة والمدة</th>
                    <th className="px-4 py-3.5 text-start">العميل</th>
                    <th className="px-4 py-3.5 text-start">الدفع</th>
                    <th className="px-4 py-3.5 text-start">الحالة</th>
                    <th className="px-4 py-3.5 text-end">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-(--border-subtle)">
                  {filteredOrders.map((order) => {
                    const waUrl = buildOrderWhatsAppUrl(
                      resolveQuickWhatsAppKind(order),
                      order,
                      siteUrl
                    );

                    return (
                      <tr
                        key={order.id}
                        tabIndex={0}
                        aria-label={`فتح تفاصيل الطلب ${order.orderCode}`}
                        onClick={() => onSelectOrder(order.id)}
                        onKeyDown={(e) => handleRowKeyDown(e, order.id)}
                        className="cursor-pointer transition-colors hover:bg-(--surface-subtle) focus-visible:bg-(--surface-subtle)"
                      >
                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex flex-col gap-0.5">
                            <span
                              dir="ltr"
                              className="w-fit font-[family-name:var(--font-num)] text-[0.84rem] font-bold text-(--ink-primary) [unicode-bidi:isolate]"
                            >
                              {order.orderCode}
                            </span>
                            <div className="flex items-center gap-1.5 text-xs text-(--ink-muted)">
                              <span>
                                {formatRelativeOrDate(
                                  order.createdAt,
                                  referenceNowMs
                                )}
                              </span>
                              {order.renewalOfOrderId && (
                                <span className="rounded-full border border-(--mint-border) bg-(--mint-soft) px-2 py-0.5 text-[0.68rem] font-semibold text-(--mint-ink)">
                                  تجديد
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex items-center gap-2.5">
                            <ServiceIcon
                              iconKey={order.planIconKey}
                              className="size-9 rounded-xl"
                            />
                            <div className="flex flex-col">
                              <span
                                dir="ltr"
                                className="w-fit font-[family-name:var(--font-num)] text-sm font-semibold text-(--ink-primary) [unicode-bidi:isolate]"
                              >
                                {order.planName}
                              </span>
                              <span className="text-xs text-(--ink-muted)">
                                {order.tierLabel}
                                {order.fulfillmentAccountLabel
                                  ? ` · ${order.fulfillmentAccountLabel}`
                                  : ""}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5">
                              <span
                                dir="ltr"
                                className="max-w-[190px] truncate font-[family-name:var(--font-num)] text-xs font-medium text-(--ink-primary) [unicode-bidi:isolate]"
                              >
                                {order.customerEmail}
                              </span>
                              <button
                                type="button"
                                onClick={(e) =>
                                  handleCopyEmail(e, order.customerEmail)
                                }
                                title="نسخ الإيميل"
                                aria-label={`نسخ إيميل ${order.customerEmail}`}
                                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-(--ink-muted) transition-colors hover:bg-(--surface-rail) hover:text-(--ink-primary)"
                              >
                                <Copy className="size-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <span
                              dir="ltr"
                              className="w-fit font-[family-name:var(--font-num)] text-xs text-(--ink-muted) [unicode-bidi:isolate]"
                            >
                              {order.customerWhatsappE164}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex flex-col gap-0.5">
                            <span
                              dir="ltr"
                              className="w-fit font-[family-name:var(--font-num)] text-sm font-bold text-(--ink-primary) tabular-nums [unicode-bidi:isolate]"
                            >
                              {formatEgp(order.amountEgp)} ج.م
                            </span>
                            <span className="text-xs text-(--ink-muted)">
                              {order.paymentMethod === "instapay"
                                ? "InstaPay"
                                : "فودافون كاش"}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <AdminStatusBadge
                            status={order.status}
                            isExpired={order.isExpired}
                            isExpiringSoon={order.isExpiringSoon}
                          />
                        </td>

                        <td className="px-4 py-3.5 text-end align-middle">
                          <div
                            className="inline-flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="مراسلة العميل عبر واتساب"
                              aria-label={`واتساب ${order.orderCode}`}
                              className="inline-flex size-9 items-center justify-center rounded-full border border-(--mint-border) bg-(--mint-soft) text-(--mint-ink) transition-colors hover:border-(--qisma-accent)"
                            >
                              <MessageCircle className="size-4" aria-hidden="true" />
                            </a>
                            <button
                              type="button"
                              onClick={() => onSelectOrder(order.id)}
                              className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-3.5 text-xs font-semibold text-(--ink-primary) transition-colors hover:border-(--border-strong)"
                            >
                              إدارة
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {filteredOrders.map((order) => {
              const waUrl = buildOrderWhatsAppUrl(
                resolveQuickWhatsAppKind(order),
                order,
                siteUrl
              );

              return (
                <div
                  key={order.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`فتح تفاصيل الطلب ${order.orderCode}`}
                  onClick={() => onSelectOrder(order.id)}
                  onKeyDown={(e) => handleRowKeyDown(e, order.id)}
                  className="qisma-glass-card flex cursor-pointer flex-col gap-3 rounded-(--qisma-radius-md) p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <ServiceIcon
                        iconKey={order.planIconKey}
                        className="size-10 rounded-xl"
                      />
                      <div className="flex flex-col">
                        <span
                          dir="ltr"
                          className="w-fit font-[family-name:var(--font-num)] text-sm font-bold text-(--ink-primary) [unicode-bidi:isolate]"
                        >
                          {order.planName}
                        </span>
                        <span className="text-xs text-(--ink-muted)">
                          {order.tierLabel} ·{" "}
                          {formatRelativeOrDate(order.createdAt, referenceNowMs)}
                        </span>
                      </div>
                    </div>
                    <AdminStatusBadge
                      status={order.status}
                      isExpired={order.isExpired}
                      isExpiringSoon={order.isExpiringSoon}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-subtle) p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-(--ink-muted)">كود الطلب</span>
                      <span
                        dir="ltr"
                        className="font-[family-name:var(--font-num)] font-bold text-(--ink-primary) [unicode-bidi:isolate]"
                      >
                        {order.orderCode}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-(--ink-muted)">المبلغ</span>
                      <span
                        dir="ltr"
                        className="font-[family-name:var(--font-num)] font-bold text-(--ink-primary) tabular-nums [unicode-bidi:isolate]"
                      >
                        {formatEgp(order.amountEgp)} ج.م ·{" "}
                        {order.paymentMethod === "instapay"
                          ? "InstaPay"
                          : "فودافون كاش"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-(--ink-muted)">الإيميل</span>
                      <span
                        dir="ltr"
                        className="max-w-[200px] truncate font-[family-name:var(--font-num)] font-medium text-(--ink-primary) [unicode-bidi:isolate]"
                      >
                        {order.customerEmail}
                      </span>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectOrder(order.id)}
                      className="qisma-btn-primary min-h-11 flex-1 text-xs font-bold"
                    >
                      عرض الإيصال والتنفيذ
                    </button>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="مراسلة العميل عبر واتساب"
                      aria-label={`واتساب ${order.orderCode}`}
                      className="inline-flex size-11 items-center justify-center rounded-full border border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                    >
                      <MessageCircle className="size-4" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={(e) => handleCopyEmail(e, order.customerEmail)}
                      aria-label="نسخ الإيميل"
                      className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-primary)"
                    >
                      <Copy className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
