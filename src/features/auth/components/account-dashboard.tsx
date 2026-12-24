"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  LogOut,
  Mail,
  Minus,
  PackageOpen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { FloatingNav } from "@/components/shared/floating-nav";
import { MobileDock } from "@/components/shared/mobile-dock";
import { ServiceIcon } from "@/components/shared/service-icon";
import type { OrderStatus, OwnerListingStatus } from "@/db/schema";
import { updateOwnerListingAction } from "@/features/owner-listings/actions";
import type { MyOwnerListing } from "@/features/owner-listings/types";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { logoutAction } from "../actions";
import type { AccountDashboardData } from "../types";

const ORDER_STATUS_DISPLAY: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  pending_review: {
    label: "قيد المراجعة",
    badgeClass:
      "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)",
  },
  payment_verified: {
    label: "تم تأكيد الدفع",
    badgeClass:
      "border-(--status-info-border) bg-(--status-info-bg) text-(--status-info-ink)",
  },
  invite_sent: {
    label: "تم إرسال الدعوة",
    badgeClass:
      "border-(--status-info-border) bg-(--status-info-bg) text-(--status-info-ink)",
  },
  active: {
    label: "نشط",
    badgeClass: "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)",
  },
  rejected: {
    label: "مرفوض",
    badgeClass:
      "border-(--danger-border) bg-(--danger-bg) text-(--danger-ink)",
  },
  cancelled: {
    label: "ملغي",
    badgeClass:
      "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)",
  },
};

const LISTING_STATUS_DISPLAY: Record<
  OwnerListingStatus,
  { label: string; badgeClass: string }
> = {
  active: {
    label: "نشط",
    badgeClass: "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)",
  },
  paused: {
    label: "متوقف مؤقتاً",
    badgeClass:
      "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)",
  },
  full: {
    label: "مكتمل المقاعد",
    badgeClass:
      "border-(--status-info-border) bg-(--status-info-bg) text-(--status-info-ink)",
  },
  pending_review: {
    label: "قيد المراجعة",
    badgeClass:
      "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)",
  },
  rejected: {
    label: "مرفوضة",
    badgeClass:
      "border-(--danger-border) bg-(--danger-bg) text-(--danger-ink)",
  },
};

function formatArabicDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

interface AccountDashboardProps {
  data: AccountDashboardData;
  initialTab?: "subscriber" | "owner";
}

export function AccountDashboard({
  data,
  initialTab = "subscriber",
}: AccountDashboardProps) {
  const { user, orders } = data;
  const [activeTab, setActiveTab] = React.useState<"subscriber" | "owner">(
    initialTab
  );
  const [listings, setListings] = React.useState<MyOwnerListing[]>(
    data.ownerListings
  );
  const [prevInitialTab, setPrevInitialTab] = React.useState(initialTab);
  const [prevOwnerListings, setPrevOwnerListings] = React.useState(
    data.ownerListings
  );
  const [busyListingId, setBusyListingId] = React.useState<string | null>(null);

  if (prevInitialTab !== initialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(initialTab);
  }

  if (prevOwnerListings !== data.ownerListings) {
    setPrevOwnerListings(data.ownerListings);
    setListings(data.ownerListings);
  }

  const activeOrdersCount = orders.filter((o) => o.status === "active").length;
  const activeEarningsEgp = listings
    .filter((l) => l.status === "active" || l.status === "full")
    .reduce(
      (sum, l) => sum + l.totalSeats * l.ownerPayoutPerSeatEgp,
      0
    );

  const handleUpdateListing = async (
    listingId: string,
    payload: { totalSeats?: number; status?: "active" | "paused" }
  ) => {
    setBusyListingId(listingId);
    try {
      const result = await updateOwnerListingAction({
        listingId,
        ...payload,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setListings((prev) =>
        prev.map((item) => (item.id === listingId ? result.listing : item))
      );
      toast.success("تم تحديث العرض بنجاح");
    } catch {
      toast.error("تعذر التحديث حالياً.");
    } finally {
      setBusyListingId(null);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <FloatingNav
        activeRoute="account"
        authSlot={
          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3.5 text-xs font-semibold text-(--ink-secondary) transition-colors hover:border-(--danger-border) hover:bg-(--danger-bg) hover:text-(--danger-ink)"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>خروج</span>
            </button>
          </form>
        }
      />

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-[920px] flex-1 flex-col gap-5 px-4 pt-5 pb-28 md:px-6 md:pt-7 md:pb-16"
      >
        {/* Compact Account Header */}
        <section
          aria-labelledby="account-profile-heading"
          className="qisma-glass-featured flex flex-col gap-4 rounded-(--qisma-radius-lg) p-5 sm:flex-row sm:items-center sm:justify-between md:p-6"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                id="account-profile-heading"
                className="m-0 text-xl font-bold text-(--ink-primary)"
              >
                أهلاً، {user.fullName}
              </h1>
              {user.emailConfirmed && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-(--mint-border) bg-(--mint-soft) px-2 py-0.5 text-[0.7rem] font-semibold text-(--mint-ink)">
                  <CheckCircle2 className="size-3" aria-hidden="true" />
                  <span>موثق</span>
                </span>
              )}
            </div>
            <p className="mt-1 mb-0 inline-flex items-center gap-1.5 text-xs font-medium text-(--ink-muted)">
              <Mail className="size-3.5" aria-hidden="true" />
              <span dir="ltr" className="font-[family-name:var(--font-num)]">
                {user.email}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:shrink-0">
            <div className="qisma-glass-recessed rounded-(--qisma-radius-sm) px-3 py-2 text-center">
              <span className="block font-[family-name:var(--font-num)] text-lg font-bold text-(--ink-primary) tabular-nums">
                {activeOrdersCount}
              </span>
              <span className="text-[0.68rem] font-medium text-(--ink-muted)">
                نشط
              </span>
            </div>
            <div className="qisma-glass-recessed rounded-(--qisma-radius-sm) px-3 py-2 text-center">
              <span className="block font-[family-name:var(--font-num)] text-lg font-bold text-(--ink-primary) tabular-nums">
                {listings.length}
              </span>
              <span className="text-[0.68rem] font-medium text-(--ink-muted)">
                باقاتي
              </span>
            </div>
            <div className="qisma-glass-recessed rounded-(--qisma-radius-sm) px-3 py-2 text-center">
              <span className="block font-[family-name:var(--font-num)] text-lg font-bold text-(--qisma-accent) tabular-nums">
                {formatEgp(activeEarningsEgp)}
              </span>
              <span className="text-[0.68rem] font-medium text-(--ink-muted)">
                ج.م/شهر
              </span>
            </div>
          </div>
        </section>

        {/* Dual-Path Tabs */}
        <div
          role="tablist"
          aria-label="أقسام الحساب"
          className="qisma-glass-card grid grid-cols-2 gap-1.5 rounded-full p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "subscriber"}
            onClick={() => setActiveTab("subscriber")}
            className={cn(
              "min-h-11 cursor-pointer rounded-full text-sm font-bold transition-colors",
              activeTab === "subscriber"
                ? "bg-(--cta-bg) text-(--cta-ink)"
                : "text-(--ink-muted) hover:text-(--ink-primary)"
            )}
          >
            اشتراكاتي ({orders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "owner"}
            onClick={() => setActiveTab("owner")}
            className={cn(
              "min-h-11 cursor-pointer rounded-full text-sm font-bold transition-colors",
              activeTab === "owner"
                ? "bg-(--cta-bg) text-(--cta-ink)"
                : "text-(--ink-muted) hover:text-(--ink-primary)"
            )}
          >
            باقاتي كمُالك ({listings.length})
          </button>
        </div>

        {/* Subscriber Tab */}
        {activeTab === "subscriber" && (
          <section aria-label="اشتراكاتي" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 text-base font-bold text-(--ink-primary)">
                طلباتي واشتراكاتي
              </h2>
              <Link
                href="/plans"
                className="qisma-btn-primary min-h-10 px-4 text-xs font-bold no-underline"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>اشتراك جديد</span>
              </Link>
            </div>

            {orders.length === 0 ? (
              <div className="qisma-glass-card flex flex-col items-center gap-3 rounded-(--qisma-radius-lg) p-8 text-center">
                <PackageOpen
                  className="size-8 text-(--ink-muted)"
                  aria-hidden="true"
                />
                <p className="m-0 text-sm font-bold text-(--ink-primary)">
                  لا توجد اشتراكات حتى الآن
                </p>
                <Link
                  href="/plans"
                  className="qisma-btn-primary min-h-11 px-6 text-sm font-bold no-underline"
                >
                  <span>تصفح الباقات</span>
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="grid gap-3">
                {orders.map((order) => {
                  const statusInfo = ORDER_STATUS_DISPLAY[order.status];
                  return (
                    <article
                      key={order.id}
                      className="qisma-glass-card qisma-glass-card-hover flex flex-col gap-3 rounded-(--qisma-radius-md) p-4 sm:flex-row sm:items-center sm:justify-between md:p-5"
                    >
                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            dir="ltr"
                            className="rounded-md border border-(--border-subtle) bg-(--surface-subtle) px-2 py-0.5 font-[family-name:var(--font-num)] text-xs font-bold text-(--ink-primary)"
                          >
                            {order.orderCode}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                              statusInfo.badgeClass
                            )}
                          >
                            {statusInfo.label}
                          </span>
                        </div>

                        <h3 className="m-0 text-base font-bold text-(--ink-primary)">
                          {order.planNameSnapshot}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-(--ink-muted)">
                          <span>{formatArabicDate(order.createdAt)}</span>
                          {order.expiresAt && (
                            <span className="inline-flex items-center gap-1 text-(--mint-ink)">
                              <CalendarClock className="size-3.5" aria-hidden="true" />
                              <span>ينتهي {formatArabicDate(order.expiresAt)}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-(--border-subtle) pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                        <span
                          dir="ltr"
                          className="font-[family-name:var(--font-num)] text-lg font-bold text-(--ink-primary) tabular-nums"
                        >
                          {formatEgp(order.amountEgp)} ج.م
                        </span>

                        <Link
                          href={`/track/${encodeURIComponent(order.trackingToken)}`}
                          className="qisma-btn-ghost min-h-9 px-3.5 text-xs font-bold no-underline"
                        >
                          <span>تتبع</span>
                          <ArrowLeft className="size-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Owner Tab */}
        {activeTab === "owner" && (
          <section aria-label="باقاتي كمُالك" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 text-base font-bold text-(--ink-primary)">
                المجموعات التي أشاركها
              </h2>
              <Link
                href="/share"
                className="qisma-btn-primary min-h-10 px-4 text-xs font-bold no-underline"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>شارك باقة</span>
              </Link>
            </div>

            {listings.length === 0 ? (
              <div className="qisma-glass-card flex flex-col items-center gap-3 rounded-(--qisma-radius-lg) p-8 text-center">
                <Users className="size-8 text-(--ink-muted)" aria-hidden="true" />
                <p className="m-0 text-sm font-bold text-(--ink-primary)">
                  لم تشارك أي باقة بعد
                </p>
                <Link
                  href="/share"
                  className="qisma-btn-primary min-h-11 px-6 text-sm font-bold no-underline"
                >
                  <span>شارك باقتك واكسب</span>
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="grid gap-3">
                {listings.map((listing) => {
                  const statusMeta = LISTING_STATUS_DISPLAY[listing.status];
                  const isAdminPaused =
                    listing.status === "paused" && listing.pausedByAdmin;
                  const isBusy = busyListingId === listing.id;
                  const canDecrease =
                    listing.totalSeats > Math.max(1, listing.occupiedSeats);
                  const canIncrease =
                    listing.totalSeats < listing.maxShareableSeats;
                  const occupancyPercent = Math.round(
                    (listing.occupiedSeats / Math.max(1, listing.totalSeats)) *
                      100
                  );

                  return (
                    <article
                      key={listing.id}
                      className="qisma-glass-card flex flex-col gap-4 rounded-(--qisma-radius-md) p-4 md:p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <ServiceIcon iconKey={listing.planIconKey} />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3
                                dir="ltr"
                                className="m-0 text-right font-[family-name:var(--font-num)] text-base font-bold text-(--ink-primary) [unicode-bidi:isolate]"
                              >
                                {listing.planName}
                              </h3>
                              <span
                                className={cn(
                                  "rounded-full border px-2.5 py-0.5 text-[0.7rem] font-bold",
                                  statusMeta.badgeClass
                                )}
                              >
                                {statusMeta.label}
                              </span>
                            </div>
                            <p className="mt-0.5 mb-0 inline-flex items-center gap-1.5 text-xs text-(--ink-muted)">
                              {listing.payoutMethod && listing.payoutAccount ? (
                                <>
                                  <span>
                                    {listing.payoutMethod === "instapay"
                                      ? "InstaPay"
                                      : "فودافون كاش"}
                                    :
                                  </span>
                                  <span dir="ltr">{listing.payoutAccount}</span>
                                </>
                              ) : (
                                <>
                                  <Wallet
                                    className="size-3.5 text-(--qisma-accent)"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    الأرباح تُضاف لمحفظتك في قِسمة عند السحب
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="text-end">
                          <span
                            dir="ltr"
                            className="font-[family-name:var(--font-num)] text-lg font-bold text-(--qisma-accent) tabular-nums"
                          >
                            {formatEgp(
                              listing.totalSeats * listing.ownerPayoutPerSeatEgp
                            )}{" "}
                            ج.م
                          </span>
                          <span className="block text-[0.7rem] text-(--ink-muted)">
                            شهرياً متوقع
                          </span>
                        </div>
                      </div>

                      {listing.status === "pending_review" && (
                        <div className="flex items-start gap-2.5 rounded-(--qisma-radius-sm) border border-(--status-pending-border) bg-(--status-pending-bg) px-3.5 py-2.5 text-xs leading-relaxed text-(--status-pending-ink)">
                          <Clock
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                          />
                          <p className="m-0 font-medium">
                            عرضك قيد مراجعة فريق قِسمة للتحقق من إثبات الاشتراك.
                            سيظهر للمشتركين فور الموافقة.
                          </p>
                        </div>
                      )}

                      {isAdminPaused && (
                        <div className="flex items-start gap-2.5 rounded-(--qisma-radius-sm) border border-(--status-pending-border) bg-(--status-pending-bg) px-3.5 py-2.5 text-xs leading-relaxed text-(--status-pending-ink)">
                          <AlertTriangle
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                          />
                          <p className="m-0 font-medium">
                            تم إيقاف هذا العرض مؤقتاً من قِبل إدارة قِسمة ولا يمكن
                            تعديله أو إعادة تفعيله ذاتياً. يرجى التواصل مع الدعم
                            لإعادة المراجعة والتفعيل.
                          </p>
                        </div>
                      )}

                      {listing.status === "rejected" && (
                        <div className="flex flex-col gap-2.5 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-3.5 py-3 text-xs text-(--danger-ink) sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-start gap-2 leading-relaxed">
                            <AlertTriangle
                              className="mt-0.5 size-4 shrink-0"
                              aria-hidden="true"
                            />
                            <div>
                              <span className="font-bold">سبب الرفض: </span>
                              <span className="font-medium">
                                {listing.rejectionReason?.trim() ||
                                  "يرجى التأكد من وضوح صورة إثبات الاشتراك النشط وإعادة التقديم."}
                              </span>
                            </div>
                          </div>
                          <Link
                            href={`/share?plan=${encodeURIComponent(listing.planSlug)}`}
                            className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-(--danger-border) bg-(--surface-pill-active) px-3.5 text-xs font-bold text-(--danger-ink) no-underline transition-colors hover:bg-(--danger-bg)"
                          >
                            <RotateCcw className="size-3.5" aria-hidden="true" />
                            <span>إعادة التقديم</span>
                          </Link>
                        </div>
                      )}

                      {/* Seat Occupancy Bar */}
                      {listing.status !== "rejected" && (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-(--ink-secondary)">
                              المقاعد المشغولة: {listing.occupiedSeats} /{" "}
                              {listing.totalSeats}
                            </span>
                            <span className="text-(--mint-ink)">
                              متاح {listing.availableSeats}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-(--surface-rail)">
                            <div
                              className="h-full rounded-full bg-(--qisma-accent) transition-all duration-300"
                              style={{ width: `${occupancyPercent}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Quick Controls */}
                      {listing.status !== "pending_review" &&
                        listing.status !== "rejected" &&
                        !isAdminPaused && (
                          <div className="flex flex-col gap-2 border-t border-(--border-subtle) pt-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="me-1 text-xs font-medium text-(--ink-muted)">
                                  المقاعد:
                                </span>
                                <button
                                  type="button"
                                  disabled={isBusy || !canDecrease}
                                  aria-label="تقليل عدد المقاعد"
                                  onClick={() =>
                                    void handleUpdateListing(listing.id, {
                                      totalSeats: listing.totalSeats - 1,
                                    })
                                  }
                                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-primary) disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Minus className="size-3.5" />
                                </button>
                                <span className="min-w-6 text-center font-[family-name:var(--font-num)] text-sm font-bold text-(--ink-primary) tabular-nums">
                                  {listing.totalSeats}
                                </span>
                                <button
                                  type="button"
                                  disabled={isBusy || !canIncrease}
                                  aria-label="زيادة عدد المقاعد"
                                  onClick={() =>
                                    void handleUpdateListing(listing.id, {
                                      totalSeats: listing.totalSeats + 1,
                                    })
                                  }
                                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-primary) disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Plus className="size-3.5" />
                                </button>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleUpdateListing(listing.id, {
                                      status:
                                        listing.status === "paused"
                                          ? "active"
                                          : "paused",
                                    })
                                  }
                                  className="qisma-btn-ghost min-h-9 px-3 text-xs font-bold disabled:opacity-50"
                                >
                                  {listing.status === "paused" ? (
                                    <>
                                      <Play className="size-3.5" />
                                      <span>استقبال طلبات جديدة</span>
                                    </>
                                  ) : (
                                    <>
                                      <Pause className="size-3.5" />
                                      <span>إيقاف الطلبات الجديدة</span>
                                    </>
                                  )}
                                </button>

                                <Link
                                  href={`/plans/${encodeURIComponent(listing.planSlug)}`}
                                  className="inline-flex min-h-9 items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3 text-xs font-bold text-(--ink-secondary) no-underline hover:text-(--qisma-accent)"
                                >
                                  <ExternalLink
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>عرض</span>
                                </Link>
                              </div>
                            </div>

                            <p className="m-0 text-[0.72rem] leading-relaxed text-(--ink-muted)">
                              {listing.status === "paused"
                                ? "الطلبات الجديدة متوقفة حالياً — عرضك مخفي عن المشتركين الجدد، والمشتركون الحاليون لن يتأثروا."
                                : "إيقاف الطلبات الجديدة يخفي عرضك عن المشتركين الجدد فقط، والمشتركون الحاليون لن يتأثروا."}
                            </p>
                          </div>
                        )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      <MobileDock activeRoute="account" />
    </div>
  );
}
