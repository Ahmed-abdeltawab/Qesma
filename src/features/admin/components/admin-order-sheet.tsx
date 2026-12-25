"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import {
  AlertCircle,
  Check,
  Copy,
  Expand,
  ExternalLink,
  RefreshCw,
  Save,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ResponsiveGlassSheet } from "@/components/shared/responsive-glass-sheet";
import { ServiceIcon } from "@/components/shared/service-icon";
import type { OrderConfirmedBy, OrderStatus } from "@/db/schema";
import { copyToClipboard } from "@/lib/clipboard";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  transitionOrderStatusAction,
  updateOrderMetadataAction,
} from "../actions";
import {
  ALLOWED_STATUS_TRANSITIONS,
  ORDER_STATUS_META,
  REJECTION_REASON_PRESETS,
  computeDefaultExpiresAt,
} from "../status-transitions";
import type { AdminOrderDetail, AdminOrderListItem } from "../types";
import { AdminStatusBadge } from "./admin-status-badge";

interface AdminOrderSheetProps {
  order: AdminOrderListItem | null;
  siteUrl: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOrderUpdated: (updated: AdminOrderDetail) => void;
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateInputToIsoEndOfDay(value: string): string | undefined {
  if (!value) return undefined;
  const parsed = new Date(`${value}T23:59:59.000Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function formatDateTimeArabic(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function formatResponseDurationArabic(minutes: number): string {
  if (minutes < 1) return "أقل من دقيقة";
  if (minutes < 60) return `${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (rem === 0) return `${hours} ساعة`;
  return `${hours} ساعة و ${rem} دقيقة`;
}

const CONFIRMED_BY_LABELS: Record<OrderConfirmedBy, string> = {
  subscriber: "المشترك",
  admin: "الأدمن",
  auto_48h: "تفعيل تلقائي (48 ساعة)",
};

interface AdminOrderSheetContentProps {
  order: AdminOrderListItem;
  siteUrl: string;
  onOpenChange: (open: boolean) => void;
  onOrderUpdated: (updated: AdminOrderDetail) => void;
}

function AdminOrderSheetContent({
  order,
  siteUrl,
  onOpenChange,
  onOrderUpdated,
}: AdminOrderSheetContentProps) {
  const router = useRouter();
  const [detail, setDetail] = React.useState<AdminOrderDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = React.useState(true);
  const [detailError, setDetailError] = React.useState<string | null>(null);
  const [detailReloadKey, setDetailReloadKey] = React.useState(0);

  const dirtyFieldsRef = React.useRef({
    fulfillmentAccount: false,
    adminNote: false,
    expiresDate: false,
  });
  const hasMutatedRef = React.useRef(false);

  const [fulfillmentAccount, setFulfillmentAccount] = React.useState(
    () => order.fulfillmentAccountLabel ?? ""
  );
  const [adminNote, setAdminNote] = React.useState(() => order.adminNote ?? "");
  const [expiresDate, setExpiresDate] = React.useState(() =>
    order.expiresAt
      ? toDateInputValue(order.expiresAt)
      : toDateInputValue(
          computeDefaultExpiresAt(new Date(), order.durationDays).toISOString()
        )
  );
  const [rejectionReason, setRejectionReason] = React.useState(
    () => order.rejectionReason ?? ""
  );
  const [showRejectBox, setShowRejectBox] = React.useState(false);

  const [receiptState, setReceiptState] = React.useState<
    "loading" | "ready" | "error"
  >("loading");
  const [receiptReloadKey, setReceiptReloadKey] = React.useState(0);
  const [inviteProofState, setInviteProofState] = React.useState<
    "loading" | "ready" | "error"
  >(() => (order.hasInviteProof ? "loading" : "error"));
  const [inviteProofReloadKey, setInviteProofReloadKey] = React.useState(0);
  const [lightboxImage, setLightboxImage] = React.useState<{
    src: string;
    alt: string;
  } | null>(null);

  const [isMutating, setIsMutating] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;

    fetch(`/api/admin/orders/${order.id}`, { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          return { kind: "unauthorized" as const };
        }
        if (!res.ok) {
          return { kind: "error" as const };
        }
        const json = (await res.json()) as { order: AdminOrderDetail };
        return { kind: "ok" as const, order: json.order };
      })
      .then((result) => {
        if (cancelled) return;
        if (result.kind === "unauthorized") {
          const msg = "انتهت جلسة الأدمن. يرجى تسجيل الدخول مجدداً.";
          setDetailError(msg);
          toast.error(msg);
          router.push("/admin/login");
          return;
        }
        if (result.kind === "error") {
          setDetailError("تعذر تحميل تفاصيل الطلب وسجل التغييرات.");
          return;
        }

        setDetailError(null);
        if (!hasMutatedRef.current) {
          setDetail(result.order);
          if (!dirtyFieldsRef.current.fulfillmentAccount) {
            setFulfillmentAccount(result.order.fulfillmentAccountLabel ?? "");
          }
          if (!dirtyFieldsRef.current.adminNote) {
            setAdminNote(result.order.adminNote ?? "");
          }
          if (result.order.expiresAt && !dirtyFieldsRef.current.expiresDate) {
            setExpiresDate(toDateInputValue(result.order.expiresAt));
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetailError("تعذر تحميل تفاصيل الطلب وسجل التغييرات.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [order.id, detailReloadKey, router]);

  const activeOrder = detail ?? {
    ...order,
    renewalOfOrderCode: null,
    statusEvents: [],
    receiptUrl: `/api/admin/orders/${order.id}/receipt`,
    inviteProofUrl: order.hasInviteProof
      ? `/api/admin/orders/${order.id}/invite-proof`
      : null,
  };

  const receiptSrc = `${activeOrder.receiptUrl}?v=${receiptReloadKey}`;
  const inviteProofSrc = activeOrder.inviteProofUrl
    ? `${activeOrder.inviteProofUrl}?v=${inviteProofReloadKey}`
    : null;
  const trackingPath = `/track/${activeOrder.trackingToken}`;
  const trackingFullUrl = `${siteUrl.replace(/\/$/, "")}${trackingPath}`;

  const allowedTransitions = ALLOWED_STATUS_TRANSITIONS[activeOrder.status];
  const primaryNextStatus: OrderStatus | null =
    activeOrder.status === "pending_review"
      ? "payment_verified"
      : activeOrder.status === "payment_verified"
        ? "invite_sent"
        : activeOrder.status === "invite_sent"
          ? "active"
          : null;

  const handleCopy = async (value: string, label: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      toast.success(`تم نسخ ${label}`);
    }
  };

  const applyMutatedOrder = (updated: AdminOrderDetail) => {
    hasMutatedRef.current = true;
    dirtyFieldsRef.current = {
      fulfillmentAccount: false,
      adminNote: false,
      expiresDate: false,
    };
    setDetailError(null);
    setDetail(updated);
    setFulfillmentAccount(updated.fulfillmentAccountLabel ?? "");
    setAdminNote(updated.adminNote ?? "");
    setRejectionReason(updated.rejectionReason ?? "");
    setExpiresDate(
      updated.expiresAt
        ? toDateInputValue(updated.expiresAt)
        : toDateInputValue(
            computeDefaultExpiresAt(new Date(), updated.durationDays).toISOString()
          )
    );
    onOrderUpdated(updated);
  };

  const handleTransition = async (toStatus: OrderStatus) => {
    if (toStatus === "rejected" && !rejectionReason.trim()) {
      setShowRejectBox(true);
      toast.error("يرجى اختيار أو كتابة سبب الرفض أولاً.");
      return;
    }

    setIsMutating(true);
    try {
      const result = await transitionOrderStatusAction({
        orderId: activeOrder.id,
        toStatus,
        fulfillmentAccountLabel: fulfillmentAccount,
        adminNote,
        rejectionReason: toStatus === "rejected" ? rejectionReason : undefined,
        expiresAt:
          toStatus === "active"
            ? dateInputToIsoEndOfDay(expiresDate)
            : undefined,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      applyMutatedOrder(result.order);
      setShowRejectBox(false);
      toast.success(
        `تم تحديث الحالة إلى «${ORDER_STATUS_META[result.order.status].label}»`
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsMutating(true);
    try {
      const result = await updateOrderMetadataAction({
        orderId: activeOrder.id,
        fulfillmentAccountLabel: fulfillmentAccount,
        adminNote,
        expiresAt:
          activeOrder.status === "active"
            ? dateInputToIsoEndOfDay(expiresDate)
            : undefined,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      applyMutatedOrder(result.order);
      toast.success("تم حفظ بيانات التشغيل بنجاح.");
    } finally {
      setIsMutating(false);
    }
  };

  const isTerminalClosed =
    activeOrder.status === "rejected" || activeOrder.status === "cancelled";

  return (
    <>
      <ResponsiveGlassSheet
        open={true}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && lightboxImage) {
            setLightboxImage(null);
            return;
          }
          onOpenChange(nextOpen);
        }}
        title={`إدارة الطلب ${activeOrder.orderCode}`}
        description={`${activeOrder.planName} · ${activeOrder.tierLabel}`}
        className="md:w-[min(820px,calc(100vw-48px))] md:max-h-[88dvh]"
        headerContent={
          <div className="flex flex-wrap items-center gap-3">
            <ServiceIcon
              iconKey={activeOrder.planIconKey}
              className="size-11 rounded-2xl"
            />
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  dir="ltr"
                  className="font-[family-name:var(--font-num)] text-base font-bold text-(--ink-primary) [unicode-bidi:isolate]"
                >
                  {activeOrder.orderCode}
                </span>
                <AdminStatusBadge
                  status={activeOrder.status}
                  isExpired={activeOrder.isExpired}
                  isExpiringSoon={activeOrder.isExpiringSoon}
                />
              </div>
              <p className="m-0 text-xs text-(--ink-muted)">
                {activeOrder.planName} · {activeOrder.tierLabel} ·{" "}
                <span
                  dir="ltr"
                  className="font-[family-name:var(--font-num)] font-semibold text-(--ink-primary) tabular-nums [unicode-bidi:isolate]"
                >
                  {formatEgp(activeOrder.amountEgp)} ج.م
                </span>{" "}
                (
                {activeOrder.paymentMethod === "instapay"
                  ? "InstaPay"
                  : "فودافون كاش"}
                )
              </p>
            </div>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Column 1: Receipt & Customer Data */}
          <div className="flex flex-col gap-4 md:col-span-5">
            <div className="overflow-hidden rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle)">
              <div className="flex items-center justify-between border-b border-(--border-subtle) px-3.5 py-2.5">
                <span className="text-xs font-bold text-(--ink-primary)">
                  إيصال التحويل
                </span>
                {receiptState === "ready" && (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImage({
                        src: receiptSrc,
                        alt: `إيصال الطلب ${activeOrder.orderCode}`,
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-2.5 py-1 text-[0.72rem] font-semibold text-(--ink-primary) hover:border-(--border-strong)"
                  >
                    <Expand className="size-3" aria-hidden="true" />
                    <span>تكبير</span>
                  </button>
                )}
              </div>

              <div className="relative flex min-h-[220px] items-center justify-center p-2">
                {receiptState === "loading" && (
                  <div className="absolute inset-2 animate-pulse rounded-xl bg-(--surface-rail)" />
                )}

                {receiptState === "error" ? (
                  <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                    <AlertCircle
                      className="size-6 text-(--danger-ink)"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-(--ink-muted)">
                      تعذر تحميل صورة الإيصال
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setReceiptState("loading");
                        setReceiptReloadKey((k) => k + 1);
                      }}
                      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-3 text-xs font-semibold text-(--ink-primary)"
                    >
                      <RefreshCw className="size-3.5" aria-hidden="true" />
                      <span>إعادة المحاولة</span>
                    </button>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={receiptSrc}
                    alt={`إيصال الطلب ${activeOrder.orderCode}`}
                    onLoad={() => setReceiptState("ready")}
                    onError={() => setReceiptState("error")}
                    onClick={() => {
                      if (receiptState === "ready") {
                        setLightboxImage({
                          src: receiptSrc,
                          alt: `إيصال الطلب ${activeOrder.orderCode}`,
                        });
                      }
                    }}
                    className={cn(
                      "max-h-[280px] w-full cursor-zoom-in rounded-xl object-contain transition-opacity",
                      receiptState === "ready" ? "opacity-100" : "opacity-0"
                    )}
                  />
                )}
              </div>
            </div>

            {inviteProofSrc && (
              <div className="overflow-hidden rounded-(--qisma-radius-md) border border-(--mint-border) bg-(--surface-subtle)">
                <div className="flex items-center justify-between border-b border-(--border-subtle) px-3.5 py-2.5">
                  <span className="text-xs font-bold text-(--ink-primary)">
                    إثبات إرسال الدعوة (من المالك)
                  </span>
                  {inviteProofState === "ready" && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          src: inviteProofSrc,
                          alt: `إثبات إرسال الدعوة للطلب ${activeOrder.orderCode}`,
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-2.5 py-1 text-[0.72rem] font-semibold text-(--ink-primary) hover:border-(--border-strong)"
                    >
                      <Expand className="size-3" aria-hidden="true" />
                      <span>تكبير</span>
                    </button>
                  )}
                </div>

                <div className="relative flex min-h-[160px] items-center justify-center p-2">
                  {inviteProofState === "loading" && (
                    <div className="absolute inset-2 animate-pulse rounded-xl bg-(--surface-rail)" />
                  )}

                  {inviteProofState === "error" ? (
                    <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
                      <AlertCircle
                        className="size-5 text-(--danger-ink)"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium text-(--ink-muted)">
                        تعذر تحميل صورة إثبات الدعوة
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setInviteProofState("loading");
                          setInviteProofReloadKey((k) => k + 1);
                        }}
                        className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-3 text-xs font-semibold text-(--ink-primary)"
                      >
                        <RefreshCw className="size-3" aria-hidden="true" />
                        <span>إعادة المحاولة</span>
                      </button>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={inviteProofSrc}
                      alt={`إثبات إرسال الدعوة للطلب ${activeOrder.orderCode}`}
                      onLoad={() => setInviteProofState("ready")}
                      onError={() => setInviteProofState("error")}
                      onClick={() => {
                        if (inviteProofState === "ready") {
                          setLightboxImage({
                            src: inviteProofSrc,
                            alt: `إثبات إرسال الدعوة للطلب ${activeOrder.orderCode}`,
                          });
                        }
                      }}
                      className={cn(
                        "max-h-[220px] w-full cursor-zoom-in rounded-xl object-contain transition-opacity",
                        inviteProofState === "ready"
                          ? "opacity-100"
                          : "opacity-0"
                      )}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Customer Quick-Copy Details */}
            <div className="flex flex-col gap-2.5 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-(--ink-muted)">إيميل العميل</span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(activeOrder.customerEmail, "إيميل العميل")
                  }
                  className="inline-flex max-w-[210px] cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-2.5 py-1 font-[family-name:var(--font-num)] font-semibold text-(--ink-primary) hover:border-(--border-strong)"
                >
                  <span dir="ltr" className="truncate [unicode-bidi:isolate]">
                    {activeOrder.customerEmail}
                  </span>
                  <Copy className="size-3 shrink-0" aria-hidden="true" />
                </button>
              </div>

              {activeOrder.customerWhatsappE164 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-(--ink-muted)">الواتساب</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        activeOrder.customerWhatsappE164!,
                        "رقم الواتساب"
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-2.5 py-1 font-[family-name:var(--font-num)] font-semibold text-(--ink-primary) hover:border-(--border-strong)"
                  >
                    <span dir="ltr" className="[unicode-bidi:isolate]">
                      {activeOrder.customerWhatsappE164}
                    </span>
                    <Copy className="size-3 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-(--ink-muted)">رابط التتبع</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(trackingFullUrl, "رابط التتبع")}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-2.5 py-1 font-semibold text-(--ink-primary) hover:border-(--border-strong)"
                  >
                    <Copy className="size-3" aria-hidden="true" />
                    <span>نسخ الرابط</span>
                  </button>
                  <a
                    href={trackingPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="فتح صفحة التتبع"
                    className="inline-flex size-7 items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-secondary) hover:text-(--ink-primary)"
                  >
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {activeOrder.renewalOfOrderCode && (
                <div className="flex items-center justify-between gap-2 border-t border-(--border-subtle) pt-2">
                  <span className="text-(--ink-muted)">تجديد للطلب</span>
                  <span
                    dir="ltr"
                    className="font-[family-name:var(--font-num)] font-bold text-(--mint-ink) [unicode-bidi:isolate]"
                  >
                    {activeOrder.renewalOfOrderCode}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 border-t border-(--border-subtle) pt-2">
                <span className="text-(--ink-muted)">تاريخ الطلب</span>
                <span className="font-medium text-(--ink-secondary)">
                  {formatDateTimeArabic(activeOrder.createdAt)}
                </span>
              </div>

              {activeOrder.ownerResponseMinutes !== null && (
                <div className="flex items-center justify-between gap-2 border-t border-(--border-subtle) pt-2">
                  <span className="text-(--ink-muted)">زمن استجابة المالك</span>
                  <span className="font-bold text-(--qisma-accent)">
                    {formatResponseDurationArabic(
                      activeOrder.ownerResponseMinutes
                    )}
                  </span>
                </div>
              )}

              {activeOrder.confirmedBy && (
                <div className="flex items-center justify-between gap-2 border-t border-(--border-subtle) pt-2">
                  <span className="text-(--ink-muted)">جهة تأكيد التفعيل</span>
                  <span className="font-semibold text-(--ink-primary)">
                    {CONFIRMED_BY_LABELS[activeOrder.confirmedBy]}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Concierge Actions & Timeline */}
          <div className="flex flex-col gap-4 md:col-span-7">
            {/* Operational Fields */}
            <form
              onSubmit={handleSaveMetadata}
              className="flex flex-col gap-3 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="fulfillment-account"
                    className="text-xs font-semibold text-(--ink-primary)"
                  >
                    حساب التفعيل (اختياري)
                  </label>
                  <input
                    id="fulfillment-account"
                    type="text"
                    value={fulfillmentAccount}
                    onChange={(e) => {
                      dirtyFieldsRef.current.fulfillmentAccount = true;
                      setFulfillmentAccount(e.target.value);
                    }}
                    placeholder="مثال: YT-Family-01"
                    className="qisma-input min-h-10 bg-(--surface-pill-active) px-3 text-xs"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="expires-date"
                    className="text-xs font-semibold text-(--ink-primary)"
                  >
                    تاريخ انتهاء الاشتراك
                  </label>
                  <input
                    id="expires-date"
                    type="date"
                    disabled={isTerminalClosed}
                    value={expiresDate}
                    onChange={(e) => {
                      dirtyFieldsRef.current.expiresDate = true;
                      setExpiresDate(e.target.value);
                    }}
                    dir="ltr"
                    className="qisma-input min-h-10 bg-(--surface-pill-active) px-3 font-[family-name:var(--font-num)] text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <span className="text-[0.7rem] text-(--ink-muted)">
                    {activeOrder.status === "active"
                      ? "يُحفظ مباشرة مع «حفظ الملاحظات»."
                      : isTerminalClosed
                        ? "غير متاح للطلبات المرفوضة أو الملغية."
                        : "يُطبّق تلقائياً عند الضغط على «تفعيل الاشتراك»."}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-note"
                  className="text-xs font-semibold text-(--ink-primary)"
                >
                  ملاحظة داخلية للأدمن
                </label>
                <textarea
                  id="admin-note"
                  rows={2}
                  value={adminNote}
                  onChange={(e) => {
                    dirtyFieldsRef.current.adminNote = true;
                    setAdminNote(e.target.value);
                  }}
                  placeholder="أي تفاصيل عن التحويل أو المقعد…"
                  className="qisma-input min-h-16 bg-(--surface-pill-active) p-2.5 text-xs"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isMutating}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-3.5 text-xs font-semibold text-(--ink-primary) transition-colors hover:border-(--border-strong) disabled:opacity-60"
                >
                  <Save className="size-3.5" aria-hidden="true" />
                  <span>حفظ الملاحظات</span>
                </button>
              </div>
            </form>

            {/* Status Transitions */}
            <div className="flex flex-col gap-2.5 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-4">
              <span className="text-xs font-bold text-(--ink-primary)">
                تحديث حالة الطلب
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {primaryNextStatus && (
                  <button
                    type="button"
                    disabled={isMutating}
                    onClick={() => handleTransition(primaryNextStatus)}
                    className="qisma-btn-primary min-h-10 px-4 text-xs font-bold disabled:opacity-60"
                  >
                    <Check className="size-4" aria-hidden="true" />
                    <span>{ORDER_STATUS_META[primaryNextStatus].actionLabel}</span>
                  </button>
                )}

                {allowedTransitions
                  .filter(
                    (status) =>
                      status !== primaryNextStatus && status !== "rejected"
                  )
                  .map((status) => (
                    <button
                      key={status}
                      type="button"
                      disabled={isMutating}
                      onClick={() => handleTransition(status)}
                      className="qisma-btn-ghost min-h-10 px-3.5 text-xs disabled:opacity-60"
                    >
                      {ORDER_STATUS_META[status].actionLabel}
                    </button>
                  ))}

                {allowedTransitions.includes("rejected") && (
                  <button
                    type="button"
                    disabled={isMutating}
                    onClick={() => setShowRejectBox((prev) => !prev)}
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-(--danger-border) bg-(--danger-bg) px-3.5 text-xs font-bold text-(--danger-ink) transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    رفض الطلب
                  </button>
                )}
              </div>

              {showRejectBox && allowedTransitions.includes("rejected") && (
                <div className="mt-1 flex flex-col gap-2.5 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) p-3">
                  <span className="text-xs font-bold text-(--danger-ink)">
                    سبب الرفض (سيُحفظ في سجل الطلب)
                  </span>

                  <div className="flex flex-wrap gap-1.5">
                    {REJECTION_REASON_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setRejectionReason(preset)}
                        className="cursor-pointer rounded-full border border-(--danger-border) bg-(--surface-pill-active) px-2.5 py-1 text-[0.72rem] font-medium text-(--ink-primary)"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="اكتب سبب الرفض بوضوح…"
                    className="qisma-input min-h-10 border-(--danger-border) bg-(--surface-pill-active) px-3 text-xs"
                  />

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(false)}
                      className="min-h-9 cursor-pointer rounded-full px-3 text-xs font-semibold text-(--ink-secondary)"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      disabled={isMutating || !rejectionReason.trim()}
                      onClick={() => handleTransition("rejected")}
                      className="inline-flex min-h-9 cursor-pointer items-center rounded-full bg-(--destructive) px-4 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      تأكيد الرفض
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Status Audit Timeline */}
            <div className="flex flex-col gap-2.5 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-(--ink-primary)">
                  سجل تغييرات الحالة
                </span>
                {isLoadingDetail && (
                  <span className="text-[0.72rem] text-(--ink-muted)">
                    جاري التحديث…
                  </span>
                )}
              </div>

              {detailError && !isLoadingDetail ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) p-3 text-xs">
                  <span className="font-medium text-(--danger-ink)">
                    {detailError}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLoadingDetail(true);
                      setDetailError(null);
                      setDetailReloadKey((k) => k + 1);
                    }}
                    className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-3 font-semibold text-(--ink-primary)"
                  >
                    <RefreshCw className="size-3" aria-hidden="true" />
                    <span>إعادة التحميل</span>
                  </button>
                </div>
              ) : activeOrder.statusEvents.length === 0 ? (
                <p className="m-0 text-xs text-(--ink-muted)">
                  {isLoadingDetail
                    ? "جاري تحميل السجل…"
                    : "لا توجد أحداث مسجلة بعد."}
                </p>
              ) : (
                <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
                  {activeOrder.statusEvents.map((ev) => (
                    <li
                      key={ev.id}
                      className="flex items-start justify-between gap-3 border-s-2 border-(--mint-border) ps-3 text-xs"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="font-bold text-(--ink-primary)">
                          {ORDER_STATUS_META[ev.toStatus].label}
                        </span>
                        {ev.note && (
                          <span className="text-(--ink-secondary)">
                            {ev.note}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-[0.72rem] text-(--ink-muted)">
                        {formatDateTimeArabic(ev.createdAt)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </div>
        {/* Nested Image Lightbox (Receipt & Invite Proof) */}
        <DialogPrimitive.Root
          open={Boolean(lightboxImage)}
          onOpenChange={(open) => {
            if (!open) setLightboxImage(null);
          }}
        >
          <DialogPrimitive.Portal>
            <DialogPrimitive.Backdrop className="fixed inset-0 z-80 bg-black/80 backdrop-blur-sm" />
            <DialogPrimitive.Popup
              onClick={() => setLightboxImage(null)}
              className="fixed inset-0 z-90 flex items-center justify-center p-4 outline-none"
            >
              <DialogPrimitive.Title className="sr-only">
                معاينة الصورة بحجم كامل
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                aria-label="إغلاق المعاينة"
                className="fixed top-4 end-4 inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <X className="size-5" aria-hidden="true" />
              </DialogPrimitive.Close>
              {lightboxImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={lightboxImage.src}
                  alt={lightboxImage.alt}
                  onClick={(e) => e.stopPropagation()}
                  className="max-h-[90dvh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
                />
              )}
            </DialogPrimitive.Popup>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      </ResponsiveGlassSheet>
    </>
  );
}

export function AdminOrderSheet({
  order,
  siteUrl,
  open,
  onOpenChange,
  onOrderUpdated,
}: AdminOrderSheetProps) {
  if (!open || !order) {
    return null;
  }

  return (
    <AdminOrderSheetContent
      key={order.id}
      order={order}
      siteUrl={siteUrl}
      onOpenChange={onOpenChange}
      onOrderUpdated={onOrderUpdated}
    />
  );
}
