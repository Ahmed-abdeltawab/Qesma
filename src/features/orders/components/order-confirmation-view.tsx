"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Clock3, Copy, MessageCircle, Plus, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { ResponsiveGlassSheet } from "@/components/shared/responsive-glass-sheet";
import { copyToClipboard } from "@/lib/clipboard";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { CreatedOrderDto, PublicPaymentConfig } from "../types";

interface OrderConfirmationViewProps {
  order: CreatedOrderDto;
  receiptName: string;
  receiptPreviewUrl: string | null;
  paymentConfig: PublicPaymentConfig;
  onStartNewOrder?: () => void;
}

export function OrderConfirmationView({
  order,
  receiptName,
  receiptPreviewUrl,
  paymentConfig,
  onStartNewOrder,
}: OrderConfirmationViewProps) {
  const [trackingSheetOpen, setTrackingSheetOpen] = React.useState(false);
  const [copiedCode, setCopiedCode] = React.useState(false);
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const paymentLabel =
    order.paymentMethod === "instapay" ? "InstaPay" : "فودافون كاش";

  const whatsappText = encodeURIComponent(
    `مرحباً قِسمة، أرسلت إيصال الدفع لطلب رقم ${order.orderCode} (${order.planName} - ${order.tierLabel} بقيمة ${order.amountEgp} ج.م). الإيميل: ${order.customerEmail}`
  );
  const whatsappUrl = `https://wa.me/${paymentConfig.supportWhatsappNumber}?text=${whatsappText}`;

  const handleCopyCode = async () => {
    const ok = await copyToClipboard(order.orderCode);
    if (!ok) {
      toast.error("تعذر النسخ تلقائياً، يرجى نسخ رقم الطلب يدوياً");
      return;
    }
    setCopiedCode(true);
    toast.success(`تم نسخ رقم الطلب: ${order.orderCode}`);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopiedCode(false);
    }, 2000);
  };

  return (
    <>
      <section
        id="confirmationView"
        aria-labelledby="confirmHeading"
        className="mx-auto max-w-[660px] animate-in fade-in-0 slide-in-from-bottom-3 duration-300"
      >
        <div className="qisma-glass-featured rounded-(--qisma-radius-lg) p-5 md:p-7">
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            <span
              aria-hidden="true"
              className="inline-flex size-16 items-center justify-center rounded-full border border-(--mint-border) bg-(--mint-soft) text-(--qisma-accent) shadow-[0_0_0_6px_var(--mint-soft)]"
            >
              <Check className="size-8" strokeWidth={2.6} />
            </span>

            <h1
              id="confirmHeading"
              className="m-0 text-[1.45rem] font-bold text-(--ink-primary)"
            >
              تم استلام طلبك وإيصال التحويل بنجاح
            </h1>

            <p className="m-0 max-w-[46ch] text-[0.9375rem] text-(--ink-secondary)">
              فريق قِسمة بيراجع التحويل دلوقتي، وهيبعتلك الدعوة الرسمية على
              إيميلك وتأكيد على الواتساب فور التفعيل.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                title="نسخ رقم الطلب"
                aria-label={`نسخ رقم الطلب ${order.orderCode}`}
                className={cn(
                  "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-4 py-1.5 font-[family-name:var(--font-num)] text-sm font-bold transition-[background-color,border-color,color,transform] duration-180 ease-(--ease-out) active:scale-[0.97] [unicode-bidi:isolate]",
                  copiedCode
                    ? "qisma-copy-pulse border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                    : "border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-primary) hover:border-(--border-strong)"
                )}
                dir="ltr"
              >
                {copiedCode ? (
                  <>
                    <Check
                      className="size-3.5 animate-in zoom-in-75 duration-150"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                    <span dir="rtl">تم النسخ</span>
                  </>
                ) : (
                  <>
                    <span>{order.orderCode}</span>
                    <Copy className="size-3.5" aria-hidden="true" />
                  </>
                )}
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-(--status-pending-border) bg-(--status-pending-bg) px-3.5 py-1.5 text-[0.8125rem] font-bold text-(--status-pending-ink)">
                <span
                  aria-hidden="true"
                  className="size-[7px] rounded-full bg-current"
                />
                <span>قيد المراجعة</span>
              </span>
            </div>
          </div>

          {/* Connected 3-Step Order Progress Rail */}
          <div
            aria-label="مراحل تنفيذ الطلب"
            className="mb-5 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-4"
          >
            <div className="grid grid-cols-3 items-start gap-2">
              <div className="relative flex flex-col items-center gap-1.5 text-center text-[0.78rem] font-bold text-(--ink-primary)">
                <div
                  aria-hidden="true"
                  className="absolute top-3.5 right-1/2 left-0 hidden h-0.5 bg-(--mint-border) sm:block"
                />
                <span className="relative z-10 inline-flex size-7 items-center justify-center rounded-full border border-(--mint-border) bg-(--cta-bg) font-[family-name:var(--font-num)] text-xs font-bold text-(--cta-ink)">
                  1
                </span>
                <span>قيد المراجعة</span>
              </div>

              <div className="relative flex flex-col items-center gap-1.5 text-center text-[0.78rem] font-medium text-(--ink-muted)">
                <div
                  aria-hidden="true"
                  className="absolute top-3.5 right-0 left-0 hidden h-0.5 bg-(--border-subtle) sm:block"
                />
                <span className="relative z-10 inline-flex size-7 items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-pill-active) font-[family-name:var(--font-num)] text-xs font-bold">
                  2
                </span>
                <span>تم إرسال الدعوة</span>
              </div>

              <div className="relative flex flex-col items-center gap-1.5 text-center text-[0.78rem] font-medium text-(--ink-muted)">
                <div
                  aria-hidden="true"
                  className="absolute top-3.5 right-0 left-1/2 hidden h-0.5 bg-(--border-subtle) sm:block"
                />
                <span className="relative z-10 inline-flex size-7 items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-pill-active) font-[family-name:var(--font-num)] text-xs font-bold">
                  3
                </span>
                <span>نشط</span>
              </div>
            </div>
          </div>

          {/* Order Summary Details */}
          <div className="mb-5 flex flex-col gap-2.5 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-4">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-(--ink-muted)">الباقة والمدة</span>
              <span className="text-left font-semibold break-words text-(--ink-primary)">
                {order.planName} · {order.tierLabel}
              </span>
            </div>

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
              <span className="text-left font-semibold text-(--ink-primary)">
                {paymentLabel}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-(--ink-muted)">إيميل استلام الدعوة</span>
              <span
                dir="ltr"
                className="font-[family-name:var(--font-num)] font-semibold break-all text-(--ink-primary) [unicode-bidi:isolate]"
              >
                {order.customerEmail}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-(--ink-muted)">رقم الواتساب</span>
              <span
                dir="ltr"
                className="font-[family-name:var(--font-num)] font-semibold text-(--ink-primary) [unicode-bidi:isolate]"
              >
                {order.customerWhatsappE164}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-(--border-subtle) pt-2 text-sm">
              <span className="text-(--ink-muted)">متابعة الطلب</span>
              <span className="text-left text-xs font-medium text-(--ink-secondary)">
                صفحة التتبع المباشر قريباً — احتفظ برقم الطلب للمتابعة عبر واتساب
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-(--border-subtle) pt-2 text-sm">
              <span className="text-(--ink-muted)">صورة الإيصال المرفقة</span>
              <div className="flex items-center gap-2.5">
                {receiptPreviewUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={receiptPreviewUrl}
                    alt="إيصال الطلب"
                    width={42}
                    height={52}
                    className="h-[52px] w-[42px] rounded-lg border border-(--border-subtle) object-cover"
                  />
                )}
                <span
                  dir="ltr"
                  className="max-w-[180px] truncate font-[family-name:var(--font-num)] text-[0.8rem] font-semibold text-(--ink-primary) [unicode-bidi:isolate]"
                >
                  {receiptName}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setTrackingSheetOpen(true)}
              className="qisma-btn-primary min-h-[50px] w-full text-[0.95rem] font-bold"
            >
              <Clock3 className="size-[17px]" strokeWidth={2.2} aria-hidden="true" />
              <span>تتبع حالة الطلب</span>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border border-(--mint-border) bg-(--mint-soft) px-4 text-[0.92rem] font-bold text-(--mint-ink) transition-[border-color,transform] duration-180 ease-(--ease-out) hover:border-(--qisma-accent) active:scale-[0.985]"
            >
              <MessageCircle className="size-[18px]" aria-hidden="true" />
              <span>دعم مباشر عبر واتساب</span>
            </a>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            {onStartNewOrder && (
              <button
                type="button"
                onClick={onStartNewOrder}
                className="qisma-btn-ghost min-h-11 px-4 text-sm"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>بدء طلب جديد</span>
              </button>
            )}

            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-(--ink-secondary) transition-colors hover:text-(--ink-primary)"
            >
              <span>تصفح باقات أخرى في قِسمة</span>
            </Link>
          </div>
        </div>
      </section>

      <ResponsiveGlassSheet
        open={trackingSheetOpen}
        onOpenChange={setTrackingSheetOpen}
        title="معاينة تتبع الطلب"
        description={`رقم الطلب ${order.orderCode} · قيد المراجعة`}
      >
        <div className="mb-4 flex flex-col gap-2.5 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-4">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-(--ink-muted)">الحالة الحالية</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-(--status-pending-border) bg-(--status-pending-bg) px-3 py-1 text-xs font-bold text-(--status-pending-ink)">
              <span
                aria-hidden="true"
                className="size-[7px] rounded-full bg-current"
              />
              <span>قيد المراجعة</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-(--ink-muted)">الوقت المتوقع للتفعيل</span>
            <span className="font-semibold text-(--ink-primary)">
              15 – 30 دقيقة
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-(--ink-muted)">الإيميل المستلم</span>
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] font-semibold break-all text-(--ink-primary) [unicode-bidi:isolate]"
            >
              {order.customerEmail}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-(--border-subtle) pt-2 text-sm">
            <span className="text-(--ink-muted)">رقم الطلب المرجعي</span>
            <button
              type="button"
              onClick={handleCopyCode}
              dir="ltr"
              className={cn(
                "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 font-[family-name:var(--font-num)] text-xs font-semibold transition-[background-color,border-color,color,transform] duration-180 ease-(--ease-out) active:scale-[0.97] [unicode-bidi:isolate]",
                copiedCode
                  ? "qisma-copy-pulse border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                  : "border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-primary) hover:border-(--border-strong)"
              )}
            >
              {copiedCode ? (
                <>
                  <Check
                    className="size-3.5 shrink-0 animate-in zoom-in-75 duration-150"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  <span dir="rtl">تم النسخ</span>
                </>
              ) : (
                <>
                  <span>{order.orderCode}</span>
                  <Copy className="size-3.5 shrink-0" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>

        <p className="mb-4 flex items-start gap-2 rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-rail) px-3.5 py-3 text-[0.84rem] font-medium text-(--ink-secondary)">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-(--qisma-accent)"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>
            صفحة التتبع المباشر عبر الرابط الفريد قيد التفعيل قريباً. حالياً
            احتفظ برقم الطلب أعلاه، وسيصلك تأكيد التفعيل والدعوة مباشرة عبر
            الواتساب والإيميل.
          </span>
        </p>

        <button
          type="button"
          onClick={() => setTrackingSheetOpen(false)}
          className="qisma-btn-primary min-h-[50px] w-full text-[0.95rem] font-bold"
        >
          <span>فهمت، إغلاق</span>
        </button>
      </ResponsiveGlassSheet>
    </>
  );
}
