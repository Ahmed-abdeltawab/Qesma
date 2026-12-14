"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Clock3,
  Loader2,
  MessageCircle,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  getRecentOrdersSnapshot,
  getServerRecentOrdersSnapshot,
  removeRecentOrder,
  saveRecentOrders,
  subscribeRecentOrders,
} from "@/lib/recent-orders";
import { cn } from "@/lib/utils";
import { lookupOrderAction } from "../actions";
import {
  normalizeOrderCodeInput,
  validateOrderCodeClient,
  validateTrackingPhoneClient,
} from "../schemas";
import {
  buildForgotCodeWhatsAppUrl,
  formatArabicDate,
} from "../status-meta";

interface TrackingLookupViewProps {
  supportWhatsappNumber: string;
}

export function TrackingLookupView({
  supportWhatsappNumber,
}: TrackingLookupViewProps) {
  const router = useRouter();
  const recentOrders = React.useSyncExternalStore(
    subscribeRecentOrders,
    getRecentOrdersSnapshot,
    getServerRecentOrdersSnapshot
  );

  const [orderCode, setOrderCode] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<{
    orderCode?: string;
    customerPhone?: string;
  }>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isPending, setIsPending] = React.useState(false);

  const handleOrderCodeChange = (value: string) => {
    setOrderCode(value);
    setFormError(null);
    if (fieldErrors.orderCode) {
      setFieldErrors((prev) => ({
        ...prev,
        orderCode: validateOrderCodeClient(value),
      }));
    }
  };

  const handlePhoneChange = (value: string) => {
    setCustomerPhone(value);
    setFormError(null);
    if (fieldErrors.customerPhone) {
      setFieldErrors((prev) => ({
        ...prev,
        customerPhone: validateTrackingPhoneClient(value),
      }));
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;

    const codeErr = validateOrderCodeClient(orderCode);
    const phoneErr = validateTrackingPhoneClient(customerPhone);

    if (codeErr || phoneErr) {
      setFieldErrors({
        orderCode: codeErr,
        customerPhone: phoneErr,
      });
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsPending(true);

    try {
      const result = await lookupOrderAction({
        orderCode: normalizeOrderCodeInput(orderCode),
        customerPhone: customerPhone.trim(),
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setFormError(result.error);
        return;
      }

      saveRecentOrders(
        result.relatedOrders.map((item) => ({
          orderCode: item.orderCode,
          trackingToken: item.trackingToken,
          planName: item.planName,
          tierLabel: item.tierLabel,
        }))
      );

      toast.success(`تم التحقق من الطلب ${result.primaryOrder.orderCode}`);
      router.push(`/track/${result.primaryOrder.trackingToken}`);
    } catch {
      setFormError("حدث خطأ أثناء البحث. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsPending(false);
    }
  };

  const forgotUrl = buildForgotCodeWhatsAppUrl(supportWhatsappNumber);

  return (
    <section
      aria-labelledby="trackHubHeading"
      className="mx-auto flex w-full max-w-[680px] flex-col gap-5"
    >
      {/* Hero Header */}
      <div className="flex flex-col items-start gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-(--mint-border) bg-(--glass-card-bg) px-3.5 py-1.5 text-[0.8125rem] font-semibold text-(--mint-ink) shadow-[var(--glass-card-specular)] backdrop-blur-[18px]">
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full bg-(--accent-bright) shadow-[0_0_0_3px_var(--mint-soft)]"
          />
          <span>متابعة فورية بدون تسجيل حساب</span>
        </div>

        <h1
          id="trackHubHeading"
          className="m-0 text-[clamp(1.45rem,3vw,2rem)] leading-[1.22] font-bold tracking-[-0.015em] text-(--ink-primary)"
        >
          تتبع طلبي واشتراكاتي
        </h1>

        <p className="m-0 text-[0.9375rem] text-(--ink-secondary)">
          أدخل رقم الطلب ورقم الواتساب المستخدم أثناء الشراء لعرض حالة التفعيل
          وموعد الانتهاء.
        </p>
      </div>

      {/* 2-Factor Verification Lookup Card */}
      <div className="qisma-glass-card rounded-(--qisma-radius-lg) p-5 md:p-6">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="lookupOrderCode"
                className="text-[0.84rem] font-semibold text-(--ink-primary)"
              >
                رقم الطلب
              </label>
              <input
                id="lookupOrderCode"
                type="text"
                dir="ltr"
                autoComplete="off"
                placeholder="QSM-XXXXXX"
                value={orderCode}
                disabled={isPending}
                onChange={(e) => handleOrderCodeChange(e.target.value)}
                onBlur={() => {
                  if (orderCode.trim().length > 0) {
                    setOrderCode(normalizeOrderCodeInput(orderCode));
                    setFieldErrors((prev) => ({
                      ...prev,
                      orderCode: validateOrderCodeClient(orderCode),
                    }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.orderCode)}
                aria-describedby={
                  fieldErrors.orderCode ? "lookupOrderCodeError" : undefined
                }
                className={cn(
                  "min-h-[48px] w-full rounded-(--qisma-radius-sm) border bg-(--surface-subtle) px-3.5 font-[family-name:var(--font-num)] text-[0.95rem] font-semibold text-(--ink-primary) uppercase transition-colors placeholder:font-normal placeholder:text-(--ink-faint) placeholder:normal-case",
                  fieldErrors.orderCode
                    ? "border-(--danger-border)"
                    : "border-(--border-subtle) focus:border-(--qisma-accent)"
                )}
              />
              {fieldErrors.orderCode && (
                <p
                  id="lookupOrderCodeError"
                  className="m-0 text-xs font-semibold text-(--danger-ink)"
                >
                  {fieldErrors.orderCode}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="lookupWhatsapp"
                className="text-[0.84rem] font-semibold text-(--ink-primary)"
              >
                رقم الواتساب المستخدم في الطلب
              </label>
              <input
                id="lookupWhatsapp"
                type="tel"
                dir="ltr"
                inputMode="tel"
                autoComplete="tel"
                placeholder="010XXXXXXXX"
                value={customerPhone}
                disabled={isPending}
                onChange={(e) => handlePhoneChange(e.target.value)}
                onBlur={() => {
                  if (customerPhone.trim().length > 0) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      customerPhone: validateTrackingPhoneClient(customerPhone),
                    }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.customerPhone)}
                aria-describedby={
                  fieldErrors.customerPhone ? "lookupWhatsappError" : undefined
                }
                className={cn(
                  "min-h-[48px] w-full rounded-(--qisma-radius-sm) border bg-(--surface-subtle) px-3.5 font-[family-name:var(--font-num)] text-[0.95rem] font-semibold text-(--ink-primary) transition-colors placeholder:font-normal placeholder:text-(--ink-faint)",
                  fieldErrors.customerPhone
                    ? "border-(--danger-border)"
                    : "border-(--border-subtle) focus:border-(--qisma-accent)"
                )}
              />
              {fieldErrors.customerPhone && (
                <p
                  id="lookupWhatsappError"
                  className="m-0 text-xs font-semibold text-(--danger-ink)"
                >
                  {fieldErrors.customerPhone}
                </p>
              )}
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-3.5 py-3 text-sm font-semibold text-(--danger-ink)"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="qisma-btn-primary min-h-[50px] w-full text-[0.95rem] font-bold disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>جاري التحقق والبحث...</span>
              </>
            ) : (
              <>
                <Search className="size-[17px]" aria-hidden="true" />
                <span>عرض حالة الطلب</span>
              </>
            )}
          </button>

          <p className="m-0 flex items-center gap-2 text-xs font-medium text-(--ink-muted)">
            <ShieldCheck
              className="size-4 shrink-0 text-(--qisma-accent)"
              aria-hidden="true"
            />
            <span>
              التحقق برقم الطلب والواتساب معاً يحمي خصوصية اشتراكاتك من أي وصول
              غير مصرح.
            </span>
          </p>
        </form>
      </div>

      {/* Recent Orders Bookmarked on This Device */}
      <div className="qisma-glass-card rounded-(--qisma-radius-lg) p-5 md:p-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock3
              className="size-[18px] text-(--qisma-accent)"
              aria-hidden="true"
            />
            <h2 className="m-0 text-[1rem] font-bold text-(--ink-primary)">
              اشتراكاتك المحفوظة على هذا الجهاز
            </h2>
          </div>

          {recentOrders.length > 0 && (
            <span className="rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-2.5 py-0.5 font-[family-name:var(--font-num)] text-xs font-bold text-(--ink-secondary) tabular-nums">
              {recentOrders.length}
            </span>
          )}
        </div>

        {recentOrders.length === 0 ? (
          <div className="flex flex-col items-start gap-2 rounded-(--qisma-radius-md) border border-dashed border-(--border-subtle) bg-(--surface-subtle) p-4 text-sm text-(--ink-secondary)">
            <p className="m-0 font-medium">
              لا توجد طلبات محفوظة على هذا المتصفح بعد. عند إتمام أي طلب أو
              البحث عنه أعلاه سيظهر هنا للوصول السريع بضغطة واحدة.
            </p>
            <Link
              href="/"
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-(--qisma-accent) hover:underline"
            >
              <span>استكشف الباقات المتاحة</span>
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {recentOrders.map((item) => (
              <li
                key={item.trackingToken}
                className="flex items-center justify-between gap-3 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-3.5 transition-colors hover:border-(--border-strong)"
              >
                <Link
                  href={`/track/${item.trackingToken}`}
                  className="flex min-w-0 flex-1 flex-col gap-1"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      dir="ltr"
                      className="font-[family-name:var(--font-num)] text-[0.95rem] font-bold text-(--ink-primary) [unicode-bidi:isolate]"
                    >
                      {item.planName}
                    </span>
                    <span className="rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-0.5 text-xs font-bold text-(--mint-ink)">
                      {item.tierLabel}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-(--ink-muted)">
                    <span
                      dir="ltr"
                      className="font-[family-name:var(--font-num)] font-bold text-(--ink-secondary) [unicode-bidi:isolate]"
                    >
                      {item.orderCode}
                    </span>
                    <span>·</span>
                    <span>
                      حُفظ في {formatArabicDate(new Date(item.savedAt).toISOString())}
                    </span>
                  </div>
                </Link>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Link
                    href={`/track/${item.trackingToken}`}
                    className="inline-flex min-h-10 items-center gap-1 rounded-full bg-(--cta-bg) px-3.5 text-xs font-bold text-(--cta-ink) transition-colors hover:bg-(--cta-hover)"
                  >
                    <span>متابعة</span>
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => removeRecentOrder(item.trackingToken)}
                    aria-label={`إزالة ${item.orderCode} من القائمة المحفوظة`}
                    title="إزالة من هذا الجهاز"
                    className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-muted) transition-colors hover:border-(--danger-border) hover:text-(--danger-ink)"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Forgot Order Code Help Card */}
      <div className="qisma-glass-card flex flex-col items-start justify-between gap-3 rounded-(--qisma-radius-lg) p-4 sm:flex-row sm:items-center md:px-5">
        <div className="space-y-0.5">
          <p className="m-0 text-sm font-bold text-(--ink-primary)">
            نسيت رقم الطلب أو لم تحفظ رابط التتبع؟
          </p>
          <p className="m-0 text-xs text-(--ink-secondary)">
            تواصل معنا عبر واتساب من نفس رقمك وسنرسل لك رابط التتبع مباشرة.
          </p>
        </div>

        <a
          href={forgotUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-(--mint-border) bg-(--mint-soft) px-4 text-xs font-bold whitespace-nowrap text-(--mint-ink) transition-colors hover:border-(--qisma-accent)"
        >
          <MessageCircle className="size-4" aria-hidden="true" />
          <span>استرجاع عبر واتساب</span>
        </a>
      </div>
    </section>
  );
}
