"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  ImageIcon,
  Link2,
  Loader2,
  LogIn,
  MailCheck,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ServiceIcon } from "@/components/shared/service-icon";
import { confirmInviteReceiptAction } from "@/features/orders/actions";
import { copyToClipboard } from "@/lib/clipboard";
import { formatEgp } from "@/lib/formatters";
import { saveRecentOrder } from "@/lib/recent-orders";
import { cn } from "@/lib/utils";
import { recordTrackingFunnelEventAction } from "../actions";
import {
  TRACKING_STATUS_META,
  buildCustomerWhatsAppUrl,
  formatArabicDateTime,
} from "../status-meta";
import type { SubscriberConfirmState, TrackedOrderDetailDto } from "../types";
import { SubscriptionCountdownCard } from "./subscription-countdown-card";
import { TrackingProgressRail } from "./tracking-progress-rail";
import { TrackingStatusBadge } from "./tracking-status-badge";

interface OrderTrackingViewProps {
  initialOrder: TrackedOrderDetailDto;
  supportWhatsappNumber: string;
  justSubmitted?: boolean;
  initialNowIso: string;
  confirmState?: SubscriberConfirmState;
  confirmableOrderId?: string | null;
}

const SESSION_STORAGE_KEY = "qisma_session_id";
const AUTO_REFRESH_MIN_INTERVAL_MS = 30_000;
const EXPIRING_SOON_WINDOW_MS = 48 * 60 * 60 * 1000;

function getOrCreateTrackingSessionId(): string {
  if (typeof window === "undefined") return "ssr_session";
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.length >= 4) {
      return existing;
    }
    const created =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `sess_${crypto.randomUUID()}`
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return `sess_${Date.now()}`;
  }
}

export function OrderTrackingView({
  initialOrder,
  supportWhatsappNumber,
  justSubmitted = false,
  initialNowIso,
  confirmState = "none",
  confirmableOrderId = null,
}: OrderTrackingViewProps) {
  const [refreshedOrder, setRefreshedOrder] =
    React.useState<TrackedOrderDetailDto | null>(null);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [isConfirmingInvite, setIsConfirmingInvite] = React.useState(false);
  const [showSubmittedBanner, setShowSubmittedBanner] =
    React.useState(justSubmitted);
  const [nowMs, setNowMs] = React.useState<number>(() => {
    const parsed = Date.parse(initialNowIso);
    return Number.isNaN(parsed) ? 0 : parsed;
  });

  const order =
    refreshedOrder && refreshedOrder.trackingToken === initialOrder.trackingToken
      ? refreshedOrder
      : initialOrder;

  const lastRefreshMsRef = React.useRef<number>(0);
  const isRefreshingRef = React.useRef<boolean>(false);

  // Bookmark order locally + record tracking_viewed analytics + strip ?submitted=1
  React.useEffect(() => {
    saveRecentOrder({
      orderCode: initialOrder.orderCode,
      trackingToken: initialOrder.trackingToken,
      planName: initialOrder.planName,
      tierLabel: initialOrder.tierLabel,
    });

    const sessionId = getOrCreateTrackingSessionId();
    void recordTrackingFunnelEventAction({
      trackingToken: initialOrder.trackingToken,
      sessionId,
      eventType: "tracking_viewed",
      context: justSubmitted ? "post_checkout" : "direct_link",
    });

    if (justSubmitted && typeof window !== "undefined") {
      try {
        const nextUrl = new URL(window.location.href);
        if (nextUrl.searchParams.has("submitted")) {
          nextUrl.searchParams.delete("submitted");
          window.history.replaceState({}, "", nextUrl.toString());
        }
      } catch {
        // Ignore history API errors
      }
    }
  }, [
    initialOrder.orderCode,
    initialOrder.trackingToken,
    initialOrder.planName,
    initialOrder.tierLabel,
    justSubmitted,
  ]);

  const refreshOrder = React.useCallback(
    async (silent: boolean) => {
      if (isRefreshingRef.current) return;
      isRefreshingRef.current = true;
      setIsRefreshing(true);
      lastRefreshMsRef.current = Date.now();

      try {
        const response = await fetch(`/api/track/${order.trackingToken}`, {
          method: "GET",
          cache: "no-store",
        });

        if (!response.ok) {
          if (!silent) {
            toast.error("تعذر تحديث حالة الطلب حالياً. حاول مرة أخرى.");
          }
          return;
        }

        const payload = (await response.json()) as {
          order?: TrackedOrderDetailDto;
        };
        if (payload?.order) {
          const nextOrder = payload.order;
          setNowMs(Date.now());
          setRefreshedOrder((prev) => {
            const current =
              prev && prev.trackingToken === initialOrder.trackingToken
                ? prev
                : initialOrder;
            if (!silent) {
              if (current.status !== nextOrder.status) {
                const label = TRACKING_STATUS_META[nextOrder.status].label;
                toast.success(`تم تحديث حالة الطلب إلى: ${label}`);
              } else {
                toast.success("تم تحديث البيانات — الحالة محدثة");
              }
            }
            return nextOrder;
          });
        }
      } catch {
        if (!silent) {
          toast.error("تعذر الاتصال بالخادم لتحديث الحالة.");
        }
      } finally {
        isRefreshingRef.current = false;
        setIsRefreshing(false);
      }
    },
    [initialOrder, order.trackingToken]
  );

  // Keep live expiry / countdown synchronized while order is active
  React.useEffect(() => {
    if (order.status !== "active" || !order.expiresAt) return;

    const syncTimer = window.setTimeout(() => {
      setNowMs(Date.now());
    }, 500);
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);

    return () => {
      window.clearTimeout(syncTimer);
      window.clearInterval(interval);
    };
  }, [order.expiresAt, order.status]);

  // Gentle auto-refresh + clock sync when user returns to browser tab
  React.useEffect(() => {
    const shouldTrackVisibility =
      order.status === "pending_review" ||
      order.status === "payment_verified" ||
      order.status === "invite_sent" ||
      order.status === "active";

    if (!shouldTrackVisibility) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      if (order.status === "active") {
        setNowMs(Date.now());
      }
      if (Date.now() - lastRefreshMsRef.current < AUTO_REFRESH_MIN_INTERVAL_MS) {
        return;
      }
      void refreshOrder(true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [order.status, refreshOrder]);

  const handleCopyCode = async () => {
    const ok = await copyToClipboard(order.orderCode);
    if (!ok) {
      toast.error("تعذر النسخ تلقائياً، يرجى نسخ رقم الطلب يدوياً");
      return;
    }
    toast.success(`تم نسخ رقم الطلب: ${order.orderCode}`);
  };

  const handleCopyTrackingLink = async () => {
    const link =
      typeof window !== "undefined"
        ? `${window.location.origin}/track/${order.trackingToken}`
        : `/track/${order.trackingToken}`;
    const ok = await copyToClipboard(link);
    if (!ok) {
      toast.error("تعذر نسخ الرابط تلقائياً");
      return;
    }
    toast.success("تم نسخ رابط تتبع الطلب الفريد");
  };

  const handleWhatsAppClick = () => {
    const sessionId = getOrCreateTrackingSessionId();
    void recordTrackingFunnelEventAction({
      trackingToken: order.trackingToken,
      sessionId,
      eventType: "whatsapp_clicked",
      context: `tracking_${order.status}`,
    });
  };

  const handleConfirmInviteReceipt = async () => {
    if (!confirmableOrderId || isConfirmingInvite) return;
    setIsConfirmingInvite(true);
    try {
      const result = await confirmInviteReceiptAction(confirmableOrderId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("تم تأكيد استلام الدعوة وبدأ عدّاد اشتراكك بنجاح");
      await refreshOrder(true);
    } catch {
      toast.error("تعذر تأكيد استلام الدعوة حالياً. حاول مرة أخرى.");
    } finally {
      setIsConfirmingInvite(false);
    }
  };

  const paymentLabel =
    order.paymentMethod === "instapay" ? "InstaPay" : "فودافون كاش";

  const expiresMs = order.expiresAt ? Date.parse(order.expiresAt) : NaN;
  const canComputeLiveExpiry =
    order.status === "active" && !Number.isNaN(expiresMs) && nowMs > 0;
  const liveIsExpired = canComputeLiveExpiry
    ? order.isExpired || expiresMs <= nowMs
    : order.isExpired;
  const liveIsExpiringSoon = canComputeLiveExpiry
    ? !liveIsExpired &&
      (order.isExpiringSoon || expiresMs - nowMs <= EXPIRING_SOON_WINDOW_MS)
    : order.isExpiringSoon;

  const whatsappUrl = buildCustomerWhatsAppUrl(
    {
      ...order,
      isExpired: liveIsExpired,
      isExpiringSoon: liveIsExpiringSoon,
    },
    supportWhatsappNumber
  );

  const showRenewButton =
    order.planIsActive &&
    Boolean(order.planSlug) &&
    ((order.status === "active" && (liveIsExpired || liveIsExpiringSoon)) ||
      order.status === "rejected" ||
      order.status === "cancelled");

  const renewHref = `/plans/${encodeURIComponent(order.planSlug)}`;

  const whatsappButtonLabel =
    order.status === "invite_sent"
      ? "مشكلة في الدعوة؟ تواصل مع الدعم"
      : order.status === "active" && (liveIsExpired || liveIsExpiringSoon)
        ? "تجديد سريع عبر واتساب"
        : "دعم مباشر عبر واتساب";

  return (
    <section
      aria-labelledby="trackOrderHeading"
      className="mx-auto flex w-full max-w-[700px] flex-col gap-4 animate-in fade-in-0 slide-in-from-bottom-2 duration-300"
    >
      {showSubmittedBanner && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-(--qisma-radius-lg) border border-(--mint-border) bg-(--mint-soft) p-4 shadow-[var(--glass-card-specular)]"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-(--cta-bg) text-(--cta-ink)"
            >
              <CheckCircle2 className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <p className="m-0 text-[0.95rem] font-bold text-(--ink-primary)">
                تم استلام طلبك وإيصال التحويل بنجاح
              </p>
              <p className="m-0 text-[0.83rem] text-(--ink-secondary)">
                احفظ رابط هذه الصفحة أو انسخه لمتابعة حالة التفعيل في أي وقت.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSubmittedBanner(false)}
            aria-label="إغلاق الرسالة"
            className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-(--ink-muted) transition-colors hover:bg-black/5 hover:text-(--ink-primary)"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main Glass Card */}
      <div className="qisma-glass-card flex flex-col gap-5 rounded-(--qisma-radius-lg) p-5 md:p-6">
        {/* Header Row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <ServiceIcon iconKey={order.planIconKey} />
            <div className="min-w-0">
              <h1
                id="trackOrderHeading"
                dir="ltr"
                className="m-0 text-right font-[family-name:var(--font-num)] text-[1.2rem] leading-tight font-bold text-(--ink-primary) [unicode-bidi:isolate]"
              >
                {order.planName}
              </h1>
              <p className="mt-1 mb-0 text-[0.85rem] font-medium text-(--ink-secondary)">
                {order.tierLabel} ·{" "}
                <span className="font-[family-name:var(--font-num)] tabular-nums">
                  {order.durationDays}
                </span>{" "}
                يوم
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <TrackingStatusBadge
              status={order.status}
              isExpired={liveIsExpired}
              isExpiringSoon={liveIsExpiringSoon}
            />
          </div>
        </div>

        {/* Order Code + Manual Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-(--border-subtle) py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-(--ink-muted)">
              رقم الطلب:
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              dir="ltr"
              title="نسخ رقم الطلب"
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3.5 py-1.5 font-[family-name:var(--font-num)] text-sm font-bold text-(--ink-primary) transition-colors hover:border-(--border-strong) [unicode-bidi:isolate]"
            >
              <span>{order.orderCode}</span>
              <Copy className="size-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => void refreshOrder(false)}
            disabled={isRefreshing}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3.5 text-xs font-semibold text-(--ink-primary) transition-colors hover:border-(--border-strong) disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={cn("size-3.5", isRefreshing && "animate-spin")}
              aria-hidden="true"
            />
            <span>{isRefreshing ? "جاري التحديث..." : "تحديث الحالة"}</span>
          </button>
        </div>

        {/* Progress Rail + Contextual Guidance */}
        <TrackingProgressRail
          status={order.status}
          isExpired={liveIsExpired}
          rejectionReason={order.rejectionReason}
        />

        {/* Subscriber Invite Confirmation CTA */}
        {order.status === "invite_sent" && (
          <div className="flex flex-col gap-3 rounded-(--qisma-radius-md) border border-(--mint-border) bg-(--mint-soft) p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-(--ink-primary)">
                <MailCheck
                  className="size-4 text-(--qisma-accent)"
                  aria-hidden="true"
                />
                <span>تأكيد استلام الدعوة الرسمية</span>
              </div>
              {order.hasInviteProof && (
                <span className="inline-flex items-center gap-1 rounded-full border border-(--mint-border) bg-(--surface-pill-active) px-2.5 py-0.5 text-[0.72rem] font-semibold text-(--mint-ink)">
                  <ImageIcon className="size-3" aria-hidden="true" />
                  <span>أرفق المالك صورة إثبات الإرسال</span>
                </span>
              )}
            </div>

            {confirmState === "can_confirm" && confirmableOrderId ? (
              <button
                type="button"
                disabled={isConfirmingInvite}
                onClick={() => void handleConfirmInviteReceipt()}
                className="qisma-btn-primary min-h-12 w-full text-sm font-bold disabled:opacity-60"
              >
                {isConfirmingInvite ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>جاري تفعيل اشتراكك…</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    <span>تأكيد استلام الدعوة وتفعيل الاشتراك</span>
                  </>
                )}
              </button>
            ) : confirmState === "needs_login" ? (
              <Link
                href={`/login?next=${encodeURIComponent(`/track/${order.trackingToken}`)}`}
                className="qisma-btn-primary min-h-12 w-full text-sm font-bold no-underline"
              >
                <LogIn className="size-4" aria-hidden="true" />
                <span>سجّل الدخول بحساب Google لتأكيد الاستلام</span>
              </Link>
            ) : (
              <p className="m-0 text-xs font-medium text-(--ink-secondary)">
                لتأكيد استلام الدعوة، يرجى تسجيل الدخول بحساب Google الخاص بصاحب
                هذا الطلب.
              </p>
            )}
          </div>
        )}

        {/* Countdown Card for Active / Expired Subscriptions */}
        {order.status === "active" && order.expiresAt && (
          <SubscriptionCountdownCard
            activatedAt={order.activatedAt}
            expiresAt={order.expiresAt}
            durationDays={order.durationDays}
            nowMs={nowMs}
            isExpired={liveIsExpired}
            isExpiringSoon={liveIsExpiringSoon}
          />
        )}

        {/* Masked Order Details */}
        <div className="flex flex-col gap-2.5 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-4">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-(--ink-muted)">المبلغ المحوّل</span>
            <span className="inline-flex items-baseline gap-1 font-semibold text-(--ink-primary)">
              <span
                dir="ltr"
                className="font-[family-name:var(--font-num)] tabular-nums [unicode-bidi:isolate]"
              >
                {formatEgp(order.amountEgp)}
              </span>
              <span>ج.م</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-(--ink-muted)">وسيلة الدفع</span>
            <span className="font-semibold text-(--ink-primary)">
              {paymentLabel}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-(--ink-muted)">إيميل استلام الدعوة</span>
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] font-semibold break-all text-(--ink-primary) [unicode-bidi:isolate]"
            >
              {order.maskedEmail}
            </span>
          </div>

          {order.maskedPhone && (
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-(--ink-muted)">رقم الواتساب</span>
              <span
                dir="ltr"
                className="font-[family-name:var(--font-num)] font-semibold text-(--ink-primary) [unicode-bidi:isolate]"
              >
                {order.maskedPhone}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-(--ink-muted)">تاريخ الطلب</span>
            <span className="font-medium text-(--ink-primary)">
              {formatArabicDateTime(order.createdAt)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--border-subtle) pt-3 text-sm">
            <span className="text-(--ink-muted)">رابط التتبع الفريد</span>
            <button
              type="button"
              onClick={handleCopyTrackingLink}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-3.5 text-xs font-bold text-(--ink-primary) transition-colors hover:border-(--border-strong)"
            >
              <Link2 className="size-3.5 text-(--qisma-accent)" aria-hidden="true" />
              <span>نسخ رابط التتبع</span>
            </button>
          </div>
        </div>

        {/* Status Timeline */}
        {order.statusEvents.length > 0 && (
          <div className="flex flex-col gap-3">
            <h2 className="m-0 text-sm font-bold text-(--ink-primary)">
              سجل تحديثات الطلب
            </h2>

            <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
              {order.statusEvents.map((ev, index) => {
                const isLatest = index === order.statusEvents.length - 1;
                const evMeta = TRACKING_STATUS_META[ev.toStatus];
                return (
                  <li
                    key={ev.id}
                    className="flex items-start justify-between gap-3 rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-subtle) px-3.5 py-2.5 text-[0.83rem]"
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-1.5 size-2 shrink-0 rounded-full",
                          isLatest ? "bg-(--accent-bright)" : "bg-(--ink-faint)"
                        )}
                      />
                      <span
                        className={cn(
                          "leading-snug",
                          isLatest
                            ? "font-bold text-(--ink-primary)"
                            : "font-medium text-(--ink-secondary)"
                        )}
                      >
                        {evMeta.timelineLabel}
                      </span>
                    </div>

                    <span className="shrink-0 text-xs text-(--ink-muted)">
                      {formatArabicDateTime(ev.createdAt)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {/* Privacy Trust Note */}
        <p className="m-0 flex items-center gap-2 rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-rail) px-3.5 py-2.5 text-xs font-medium text-(--ink-secondary)">
          <ShieldCheck
            className="size-4 shrink-0 text-(--qisma-accent)"
            aria-hidden="true"
          />
          <span>
            تفعيل رسمي عبر الدعوة على إيميلك الشخصي بدون مشاركة كلمة المرور، مع
            إخفاء بياناتك الحساسة على رابط التتبع.
          </span>
        </p>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleWhatsAppClick}
            className="qisma-btn-primary min-h-[50px] w-full text-[0.94rem] font-bold"
          >
            <MessageCircle className="size-[18px]" aria-hidden="true" />
            <span>{whatsappButtonLabel}</span>
          </a>

          {showRenewButton ? (
            <Link
              href={renewHref}
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border border-(--mint-border) bg-(--mint-soft) px-4 text-[0.92rem] font-bold text-(--mint-ink) transition-[border-color,transform] duration-180 ease-(--ease-out) hover:border-(--qisma-accent) active:scale-[0.985]"
            >
              <RotateCcw className="size-[17px]" aria-hidden="true" />
              <span>
                {order.status === "rejected" || order.status === "cancelled"
                  ? "إعادة طلب الباقة"
                  : "تجديد الاشتراك الآن"}
              </span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleCopyTrackingLink}
              className="qisma-btn-ghost min-h-[50px] w-full gap-2 text-[0.92rem]"
            >
              <Link2 className="size-[17px]" aria-hidden="true" />
              <span>نسخ رابط المتابعة</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/track"
            className="inline-flex min-h-11 items-center rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-4 text-sm font-semibold text-(--ink-primary) transition-colors hover:border-(--border-strong)"
          >
            كل طلباتي واشتراكاتي
          </Link>

          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-(--ink-secondary) transition-colors hover:text-(--ink-primary)"
          >
            ← تصفح الباقات
          </Link>
        </div>
      </div>
    </section>
  );
}
