"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { PaymentMethod, TierKey } from "@/db/schema";
import { formatEgp, normalizeEgyptPhone } from "@/lib/formatters";
import { recordCheckoutStartedAction } from "../actions";
import { validateReceiptFileClient } from "../schemas";
import type {
  CheckoutPlanOption,
  CheckoutTierOption,
  CreatedOrderDto,
  CreateOrderErrorResponse,
  OrderFieldErrors,
  PublicPaymentConfig,
} from "../types";
import { CheckoutStepDetails } from "./checkout-step-details";
import { CheckoutStepPayment } from "./checkout-step-payment";
import { CheckoutStepReceipt } from "./checkout-step-receipt";
import { OrderConfirmationView } from "./order-confirmation-view";
import { OrderSummaryCard } from "./order-summary-card";

interface CheckoutExperienceProps {
  plans: CheckoutPlanOption[];
  initialPlanSlug: string;
  initialTierKey: TierKey;
  paymentConfig: PublicPaymentConfig;
}

const SESSION_STORAGE_KEY = "qisma_session_id";

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") {
    return "ssr_session";
  }
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.length >= 4) {
      return existing;
    }
    const created =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return `sess_${Date.now()}`;
  }
}

function validateEmailValue(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return "يرجى إدخال بريدك الإلكتروني الشخصي لاستلام الدعوة.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return "تأكد من كتابة بريد إلكتروني صحيح (مثال: name@gmail.com).";
  }
  return undefined;
}

function validatePhoneValue(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return "يرجى إدخال رقم الواتساب المصري للتواصل وتأكيد التفعيل.";
  }
  if (!normalizeEgyptPhone(trimmed)) {
    return "أدخل رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015 (أو +20).";
  }
  return undefined;
}

export function CheckoutExperience({
  plans,
  initialPlanSlug,
  initialTierKey,
  paymentConfig,
}: CheckoutExperienceProps) {
  const [planSlug, setPlanSlug] = React.useState(initialPlanSlug);
  const [tierKey, setTierKey] = React.useState<TierKey>(initialTierKey);
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod>("instapay");

  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<OrderFieldErrors>({});

  const [receiptFile, setReceiptFile] = React.useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = React.useState<
    string | null
  >(null);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedOrder, setSubmittedOrder] =
    React.useState<CreatedOrderDto | null>(null);
  const [submittedReceiptName, setSubmittedReceiptName] = React.useState("");

  const emailInputRef = React.useRef<HTMLInputElement | null>(null);
  const phoneInputRef = React.useRef<HTMLInputElement | null>(null);
  const dropzoneRef = React.useRef<HTMLDivElement | null>(null);
  const previewUrlRef = React.useRef<string | null>(null);
  const trackedKeysRef = React.useRef<Set<string>>(new Set());

  const activePlan = React.useMemo(
    () => plans.find((p) => p.slug === planSlug) ?? plans[0],
    [plans, planSlug]
  );

  const activeTier: CheckoutTierOption = React.useMemo(
    () =>
      activePlan.tiers.find((t) => t.tierKey === tierKey) ??
      activePlan.tiers.find((t) => t.tierKey === activePlan.defaultTierKey) ??
      activePlan.tiers[0],
    [activePlan, tierKey]
  );

  React.useEffect(() => {
    previewUrlRef.current = receiptPreviewUrl;
  }, [receiptPreviewUrl]);

  React.useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    const trackingKey = `${activePlan.slug}:${activeTier.tierKey}`;
    if (trackedKeysRef.current.has(trackingKey)) {
      return;
    }
    trackedKeysRef.current.add(trackingKey);

    const sessionId = getOrCreateSessionId();
    void recordCheckoutStartedAction({
      planSlug: activePlan.slug,
      tierKey: activeTier.tierKey,
      sessionId,
    });
  }, [activePlan.slug, activeTier.tierKey]);

  const syncUrlParams = React.useCallback(
    (nextSlug: string, nextTier: TierKey) => {
      if (typeof window === "undefined") return;
      try {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set("plan", nextSlug);
        nextUrl.searchParams.set("tier", nextTier);
        window.history.replaceState({}, "", nextUrl.toString());
      } catch {
        // Ignore history errors in restricted contexts
      }
    },
    []
  );

  const handlePlanChange = (nextSlug: string) => {
    const nextPlan = plans.find((p) => p.slug === nextSlug);
    if (!nextPlan) return;
    const nextTier =
      nextPlan.tiers.find((t) => t.tierKey === nextPlan.defaultTierKey)
        ?.tierKey ?? nextPlan.tiers[0].tierKey;

    setPlanSlug(nextPlan.slug);
    setTierKey(nextTier);
    syncUrlParams(nextPlan.slug, nextTier);
  };

  const handleTierChange = (nextTier: TierKey) => {
    setTierKey(nextTier);
    syncUrlParams(activePlan.slug, nextTier);
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (fieldErrors.customerEmail) {
      const nextErr = validateEmailValue(value);
      setFieldErrors((prev) => ({ ...prev, customerEmail: nextErr }));
    }
  };

  const handlePhoneChange = (value: string) => {
    setPhone(value);
    if (fieldErrors.customerPhone) {
      const nextErr = validatePhoneValue(value);
      setFieldErrors((prev) => ({ ...prev, customerPhone: nextErr }));
    }
  };

  const handleSelectReceipt = (file: File | null) => {
    if (!file) return;
    const validationErr = validateReceiptFileClient(file);
    if (validationErr) {
      setFieldErrors((prev) => ({ ...prev, receipt: validationErr }));
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const objectUrl = URL.createObjectURL(file);
    setReceiptFile(file);
    setReceiptPreviewUrl(objectUrl);
    setFieldErrors((prev) => ({ ...prev, receipt: undefined }));
    toast.success("تم إرفاق صورة الإيصال بنجاح");
  };

  const handleRemoveReceipt = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    setReceiptFile(null);
    setReceiptPreviewUrl(null);
  };

  const focusFirstInvalid = (errors: OrderFieldErrors) => {
    if (errors.customerEmail && emailInputRef.current) {
      emailInputRef.current.focus();
      emailInputRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }
    if (errors.customerPhone && phoneInputRef.current) {
      phoneInputRef.current.focus();
      phoneInputRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }
    if (errors.receipt && dropzoneRef.current) {
      dropzoneRef.current.focus();
      dropzoneRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  };

  const submitOrder = async () => {
    if (isSubmitting) return;

    const emailErr = validateEmailValue(email);
    const phoneErr = validatePhoneValue(phone);
    const receiptErr = validateReceiptFileClient(receiptFile) ?? undefined;

    if (emailErr || phoneErr || receiptErr || !receiptFile) {
      const nextErrors: OrderFieldErrors = {
        customerEmail: emailErr,
        customerPhone: phoneErr,
        receipt: receiptErr,
      };
      setFieldErrors(nextErrors);
      focusFirstInvalid(nextErrors);
      toast.error("يرجى استكمال البيانات المطلوبة وإرفاق الإيصال");
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});

    try {
      const formData = new FormData();
      formData.set("planSlug", activePlan.slug);
      formData.set("tierKey", activeTier.tierKey);
      formData.set("customerEmail", email.trim());
      formData.set("customerPhone", phone.trim());
      formData.set("paymentMethod", paymentMethod);
      formData.set("sessionId", getOrCreateSessionId());
      formData.set("receipt", receiptFile);

      const response = await fetch("/api/orders", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json().catch(() => null)) as
        | { order?: CreatedOrderDto }
        | CreateOrderErrorResponse
        | null;

      if (!response.ok || !payload || !("order" in payload) || !payload.order) {
        const errPayload = payload as CreateOrderErrorResponse | null;
        if (errPayload?.fieldErrors) {
          setFieldErrors(errPayload.fieldErrors);
          focusFirstInvalid(errPayload.fieldErrors);
        }
        toast.error(
          errPayload?.error || "تعذر إرسال الطلب. يرجى المحاولة مرة أخرى."
        );
        return;
      }

      setSubmittedReceiptName(receiptFile.name);
      setSubmittedOrder(payload.order);
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast.success(`تم إرسال الطلب بنجاح (${payload.order.orderCode})`);
    } catch {
      toast.error("حدث خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitOrder();
  };

  if (submittedOrder) {
    return (
      <OrderConfirmationView
        order={submittedOrder}
        receiptName={submittedReceiptName || "receipt.png"}
        receiptPreviewUrl={receiptPreviewUrl}
        paymentConfig={paymentConfig}
      />
    );
  }

  return (
    <>
      <section id="checkoutView" aria-labelledby="checkoutHeading">
        <div className="mb-5 flex flex-col items-start gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-(--mint-border) bg-(--glass-card-bg) px-3.5 py-1.5 text-[0.8125rem] font-semibold text-(--mint-ink) shadow-[var(--glass-card-specular),0_4px_14px_-6px_rgba(15,23,42,0.06)] backdrop-blur-[18px]">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full bg-(--accent-bright) shadow-[0_0_0_3px_var(--mint-soft)]"
            />
            <span>دفع محلي بالجنيه · تفعيل رسمي عبر الدعوات</span>
          </div>

          <h1
            id="checkoutHeading"
            className="m-0 text-[clamp(1.45rem,3vw,2rem)] leading-[1.22] font-bold tracking-[-0.015em] text-(--ink-primary)"
          >
            إتمام الاشتراك في ٣ خطوات
          </h1>

          <p className="m-0 text-[0.9375rem] text-(--ink-secondary)">
            أدخل بيانات استلام الدعوة، حوّل المبلغ محلياً، وارفع لقطة شاشة
            الإيصال.
          </p>
        </div>

        <form
          id="checkoutForm"
          noValidate
          onSubmit={handleFormSubmit}
          className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(350px,0.9fr)] lg:items-start lg:gap-6"
        >
          <div className="flex flex-col gap-4 lg:gap-5">
            <CheckoutStepDetails
              email={email}
              phone={phone}
              emailError={fieldErrors.customerEmail}
              phoneError={fieldErrors.customerPhone}
              emailInputRef={emailInputRef}
              phoneInputRef={phoneInputRef}
              onEmailChange={handleEmailChange}
              onPhoneChange={handlePhoneChange}
              onEmailBlur={() =>
                setFieldErrors((prev) => ({
                  ...prev,
                  customerEmail: validateEmailValue(email),
                }))
              }
              onPhoneBlur={() =>
                setFieldErrors((prev) => ({
                  ...prev,
                  customerPhone: validatePhoneValue(phone),
                }))
              }
            />

            <CheckoutStepPayment
              paymentMethod={paymentMethod}
              amountEgp={activeTier.priceEgp}
              paymentConfig={paymentConfig}
              onPaymentMethodChange={setPaymentMethod}
            />

            <CheckoutStepReceipt
              receiptFile={receiptFile}
              receiptPreviewUrl={receiptPreviewUrl}
              receiptError={fieldErrors.receipt}
              dropzoneRef={dropzoneRef}
              onSelectFile={handleSelectReceipt}
              onRemoveFile={handleRemoveReceipt}
            />
          </div>

          <OrderSummaryCard
            plans={plans}
            activePlan={activePlan}
            activeTier={activeTier}
            isSubmitting={isSubmitting}
            onPlanChange={handlePlanChange}
            onTierChange={handleTierChange}
          />
        </form>
      </section>

      {/* Mobile Sticky Bottom Summary / Confirm Bar (< 1024px) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-(--glass-card-border) bg-(--glass-nav-scrolled-bg) px-4 pt-2.5 pb-[calc(12px+env(safe-area-inset-bottom,0px))] shadow-[0_-10px_30px_-12px_rgba(15,23,42,0.16)] backdrop-blur-[24px] lg:hidden">
        <div className="mx-auto flex max-w-[640px] items-center justify-between gap-3">
          <div className="flex shrink-0 flex-col">
            <span className="text-xs font-semibold text-(--ink-muted)">
              {activePlan.name} · {activeTier.label}
            </span>
            <span className="font-[family-name:var(--font-num)] text-[1.15rem] font-bold text-(--ink-primary) tabular-nums">
              {formatEgp(activeTier.priceEgp)} ج.م
            </span>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void submitOrder()}
            className="qisma-btn-primary min-h-12 flex-1 px-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>جاري الإرسال...</span>
              </>
            ) : (
              <span>تأكيد الطلب وإرسال الإيصال</span>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
