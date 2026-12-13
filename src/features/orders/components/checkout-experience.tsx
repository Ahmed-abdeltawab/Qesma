"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import type { PaymentMethod, TierKey } from "@/db/schema";
import { formatEgp } from "@/lib/formatters";
import { saveRecentOrder } from "@/lib/recent-orders";
import { recordCheckoutStartedAction } from "../actions";
import {
  validateCustomerEmailClient,
  validateCustomerPhoneClient,
  validateReceiptFileClient,
} from "../schemas";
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
  requestedPlanUnavailable?: boolean;
  paymentConfig: PublicPaymentConfig;
}

const SESSION_STORAGE_KEY = "qisma_session_id";
const CHECKOUT_STARTED_SESSION_KEY = "qisma_checkout_started_session";
const LAST_SUBMITTED_ORDER_KEY = "qisma_last_submitted_order";
const LAST_ORDER_TTL_MS = 30 * 60 * 1000;
const ORDER_SUBMIT_TIMEOUT_MS = 30_000;

interface StoredSubmittedOrder {
  order: CreatedOrderDto;
  receiptName: string;
  savedAt: number;
}

const SUBMITTED_ORDER_EVENT = "qisma-submitted-order-change";
let cachedOrderRaw: string | null = null;
let cachedOrderParsed: StoredSubmittedOrder | null = null;

function subscribeSubmittedOrder(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const onChange = () => callback();
  window.addEventListener("storage", onChange);
  window.addEventListener(SUBMITTED_ORDER_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SUBMITTED_ORDER_EVENT, onChange);
  };
}

function getSubmittedOrderSnapshot(): StoredSubmittedOrder | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(LAST_SUBMITTED_ORDER_KEY);
    if (!raw) {
      cachedOrderRaw = null;
      cachedOrderParsed = null;
      return null;
    }
    if (raw === cachedOrderRaw) {
      return cachedOrderParsed;
    }
    const parsed = JSON.parse(raw) as StoredSubmittedOrder;
    const isFresh =
      Boolean(parsed?.order?.orderCode) &&
      typeof parsed.savedAt === "number" &&
      Date.now() - parsed.savedAt < LAST_ORDER_TTL_MS;
    if (!isFresh) {
      window.sessionStorage.removeItem(LAST_SUBMITTED_ORDER_KEY);
      cachedOrderRaw = null;
      cachedOrderParsed = null;
      return null;
    }
    cachedOrderRaw = raw;
    cachedOrderParsed = parsed;
    return cachedOrderParsed;
  } catch {
    return null;
  }
}

function getServerSubmittedOrderSnapshot(): StoredSubmittedOrder | null {
  return null;
}

function writeSubmittedOrderSnapshot(stored: StoredSubmittedOrder | null): void {
  if (typeof window === "undefined") return;
  try {
    if (stored) {
      const serialized = JSON.stringify(stored);
      cachedOrderRaw = serialized;
      cachedOrderParsed = stored;
      window.sessionStorage.setItem(LAST_SUBMITTED_ORDER_KEY, serialized);
    } else {
      cachedOrderRaw = null;
      cachedOrderParsed = null;
      window.sessionStorage.removeItem(LAST_SUBMITTED_ORDER_KEY);
    }
    window.dispatchEvent(new Event(SUBMITTED_ORDER_EVENT));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function generateClientUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") {
    return "ssr_session";
  }
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.length >= 4) {
      return existing;
    }
    const created = `sess_${generateClientUuid()}`;
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return `sess_${Date.now()}`;
  }
}

export function CheckoutExperience({
  plans,
  initialPlanSlug,
  initialTierKey,
  requestedPlanUnavailable = false,
  paymentConfig,
}: CheckoutExperienceProps) {
  const router = useRouter();

  const [planSlug, setPlanSlug] = React.useState(initialPlanSlug);
  const [tierKey, setTierKey] = React.useState<TierKey>(initialTierKey);
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod>("instapay");

  const [unavailableNoticeDismissed, setUnavailableNoticeDismissed] =
    React.useState(false);

  const storedSubmission = React.useSyncExternalStore(
    subscribeSubmittedOrder,
    getSubmittedOrderSnapshot,
    getServerSubmittedOrderSnapshot
  );

  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<OrderFieldErrors>({});

  const [receiptFile, setReceiptFile] = React.useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = React.useState<
    string | null
  >(null);
  const [receiptAttachedPrice, setReceiptAttachedPrice] = React.useState<
    number | null
  >(null);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedOrder, setSubmittedOrder] =
    React.useState<CreatedOrderDto | null>(null);
  const [submittedReceiptName, setSubmittedReceiptName] = React.useState("");

  const emailInputRef = React.useRef<HTMLInputElement | null>(null);
  const phoneInputRef = React.useRef<HTMLInputElement | null>(null);
  const step3CardRef = React.useRef<HTMLElement | null>(null);
  const dropzoneRef = React.useRef<HTMLDivElement | null>(null);
  const previewUrlRef = React.useRef<string | null>(null);
  const submittingRef = React.useRef(false);
  const idempotencyKeyRef = React.useRef<string>(generateClientUuid());
  const lastInitialRef = React.useRef({
    planSlug: initialPlanSlug,
    tierKey: initialTierKey,
  });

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
    const prev = lastInitialRef.current;
    if (
      prev.planSlug !== initialPlanSlug ||
      prev.tierKey !== initialTierKey
    ) {
      lastInitialRef.current = {
        planSlug: initialPlanSlug,
        tierKey: initialTierKey,
      };
      setPlanSlug(initialPlanSlug);
      setTierKey(initialTierKey);
    }
  }, [initialPlanSlug, initialTierKey]);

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
    idempotencyKeyRef.current = generateClientUuid();
  }, [planSlug, tierKey, email, phone, paymentMethod, receiptFile]);

  React.useEffect(() => {
    const sessionId = getOrCreateSessionId();
    try {
      const alreadyTrackedSession = window.sessionStorage.getItem(
        CHECKOUT_STARTED_SESSION_KEY
      );
      if (alreadyTrackedSession === sessionId) {
        return;
      }
      window.sessionStorage.setItem(CHECKOUT_STARTED_SESSION_KEY, sessionId);
    } catch {
      // Fall through if sessionStorage is blocked
    }

    void recordCheckoutStartedAction({
      planSlug: initialPlanSlug,
      tierKey: initialTierKey,
      sessionId,
    });
  }, [initialPlanSlug, initialTierKey]);

  const syncUrlParams = React.useCallback(
    (nextSlug: string, nextTier: TierKey) => {
      lastInitialRef.current = {
        planSlug: nextSlug,
        tierKey: nextTier,
      };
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

  const notifyIfPriceChangedWithReceipt = (nextPriceEgp: number) => {
    if (receiptFile && receiptAttachedPrice !== null) {
      if (nextPriceEgp !== receiptAttachedPrice) {
        toast.warning(
          `تغيّر المبلغ المطلوب إلى ${formatEgp(nextPriceEgp)} ج.م. تأكد من ملاءمة الإيصال المرفق أو أرفق إيصالاً جديداً.`
        );
      }
    }
  };

  const handlePlanChange = (nextSlug: string) => {
    const nextPlan = plans.find((p) => p.slug === nextSlug);
    if (!nextPlan) return;
    const nextTier =
      nextPlan.tiers.find((t) => t.tierKey === nextPlan.defaultTierKey) ??
      nextPlan.tiers[0];

    setPlanSlug(nextPlan.slug);
    setTierKey(nextTier.tierKey);
    setUnavailableNoticeDismissed(true);
    syncUrlParams(nextPlan.slug, nextTier.tierKey);
    notifyIfPriceChangedWithReceipt(nextTier.priceEgp);
  };

  const handleTierChange = (nextTierKey: TierKey) => {
    const nextTier = activePlan.tiers.find((t) => t.tierKey === nextTierKey);
    setTierKey(nextTierKey);
    syncUrlParams(activePlan.slug, nextTierKey);
    if (nextTier) {
      notifyIfPriceChangedWithReceipt(nextTier.priceEgp);
    }
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (fieldErrors.customerEmail) {
      const nextErr = validateCustomerEmailClient(value);
      setFieldErrors((prev) => ({ ...prev, customerEmail: nextErr }));
    }
  };

  const handlePhoneChange = (value: string) => {
    setPhone(value);
    if (fieldErrors.customerPhone) {
      const nextErr = validateCustomerPhoneClient(value);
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
    setReceiptAttachedPrice(activeTier.priceEgp);
    setFieldErrors((prev) => ({ ...prev, receipt: undefined }));
    toast.success("تم إرفاق صورة الإيصال بنجاح");
  };

  const handleRemoveReceipt = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    setReceiptFile(null);
    setReceiptPreviewUrl(null);
    setReceiptAttachedPrice(null);
  };

  const handleStartNewOrder = () => {
    writeSubmittedOrderSnapshot(null);
    try {
      window.sessionStorage.removeItem(CHECKOUT_STARTED_SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
    handleRemoveReceipt();
    setSubmittedOrder(null);
    setSubmittedReceiptName("");
    setFieldErrors({});
    idempotencyKeyRef.current = generateClientUuid();
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    if (errors.receipt) {
      const receiptTarget = dropzoneRef.current ?? step3CardRef.current;
      if (receiptTarget) {
        receiptTarget.focus();
        receiptTarget.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }
  };

  const submitOrder = async () => {
    if (submittingRef.current) return;

    const emailErr = validateCustomerEmailClient(email);
    const phoneErr = validateCustomerPhoneClient(phone);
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

    submittingRef.current = true;
    setIsSubmitting(true);
    setFieldErrors({});

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), ORDER_SUBMIT_TIMEOUT_MS);

    try {
      const formData = new FormData();
      formData.set("planSlug", activePlan.slug);
      formData.set("tierKey", activeTier.tierKey);
      formData.set("customerEmail", email.trim());
      formData.set("customerPhone", phone.trim());
      formData.set("paymentMethod", paymentMethod);
      formData.set("expectedAmountEgp", String(activeTier.priceEgp));
      formData.set("idempotencyKey", idempotencyKeyRef.current);
      formData.set("sessionId", getOrCreateSessionId());
      formData.set("receipt", receiptFile);

      const response = await fetch("/api/orders", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => null)) as
        | { order?: CreatedOrderDto }
        | CreateOrderErrorResponse
        | null;

      if (!response.ok || !payload || !("order" in payload) || !payload.order) {
        const errPayload = payload as CreateOrderErrorResponse | null;
        if (response.status === 409) {
          toast.error(
            errPayload?.error ||
              "تم تحديث سعر الباقة. جاري تحديث الصفحة بالأسعار الجديدة."
          );
          router.refresh();
          return;
        }
        if (errPayload?.fieldErrors) {
          setFieldErrors(errPayload.fieldErrors);
          focusFirstInvalid(errPayload.fieldErrors);
        }
        toast.error(
          errPayload?.error || "تعذر إرسال الطلب. يرجى المحاولة مرة أخرى."
        );
        return;
      }

      const nextReceiptName = receiptFile.name;
      saveRecentOrder({
        orderCode: payload.order.orderCode,
        trackingToken: payload.order.trackingToken,
        planName: payload.order.planName,
        tierLabel: payload.order.tierLabel,
      });

      try {
        window.sessionStorage.removeItem(CHECKOUT_STARTED_SESSION_KEY);
      } catch {
        // Ignore storage errors
      }
      writeSubmittedOrderSnapshot(null);

      setSubmittedReceiptName(nextReceiptName);
      setSubmittedOrder(payload.order);

      toast.success(`تم استلام الطلب بنجاح (${payload.order.orderCode})`);
      router.push(`/track/${payload.order.trackingToken}?submitted=1`);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        toast.error(
          "انتهت مهلة رفع الإيصال بسبب بطء الاتصال. يرجى المحاولة مرة أخرى."
        );
      } else {
        toast.error("حدث خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.");
      }
    } finally {
      clearTimeout(timeoutId);
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitOrder();
  };

  const priceChangeWarning =
    receiptFile &&
    receiptAttachedPrice !== null &&
    receiptAttachedPrice !== activeTier.priceEgp
      ? `تنبيه: تم تغيير الباقة أو المدة وأصبح المبلغ المطلوب ${formatEgp(activeTier.priceEgp)} ج.م بدلاً من ${formatEgp(receiptAttachedPrice)} ج.م. تأكد أن الإيصال المرفق يطابق المبلغ الجديد.`
      : undefined;

  const recoveredSubmission =
    storedSubmission && storedSubmission.order.planSlug === initialPlanSlug
      ? storedSubmission
      : null;

  const activeSubmittedOrder =
    submittedOrder ?? recoveredSubmission?.order ?? null;
  const activeSubmittedReceiptName = submittedOrder
    ? submittedReceiptName
    : recoveredSubmission?.receiptName || "receipt.png";

  const showUnavailableNotice =
    requestedPlanUnavailable && !unavailableNoticeDismissed;

  if (activeSubmittedOrder) {
    return (
      <OrderConfirmationView
        order={activeSubmittedOrder}
        receiptName={activeSubmittedReceiptName || "receipt.png"}
        receiptPreviewUrl={receiptPreviewUrl}
        paymentConfig={paymentConfig}
        onStartNewOrder={handleStartNewOrder}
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

        {showUnavailableNotice && (
          <div
            role="status"
            className="mb-4 flex items-center justify-between gap-3 rounded-(--qisma-radius-md) border border-(--status-pending-border) bg-(--status-pending-bg) px-4 py-3 text-sm font-semibold text-(--status-pending-ink)"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>
                الباقة المطلوبة غير متاحة حالياً، تم اختيار باقة بديلة يمكنك
                تغييرها من ملخص الطلب.
              </span>
            </div>

            <button
              type="button"
              onClick={() => setUnavailableNoticeDismissed(true)}
              aria-label="إغلاق التنبيه"
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-current/80 transition-colors hover:bg-black/5 hover:text-current"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}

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
              disabled={isSubmitting}
              emailInputRef={emailInputRef}
              phoneInputRef={phoneInputRef}
              onEmailChange={handleEmailChange}
              onPhoneChange={handlePhoneChange}
              onEmailBlur={() =>
                setFieldErrors((prev) => ({
                  ...prev,
                  customerEmail: validateCustomerEmailClient(email),
                }))
              }
              onPhoneBlur={() =>
                setFieldErrors((prev) => ({
                  ...prev,
                  customerPhone: validateCustomerPhoneClient(phone),
                }))
              }
            />

            <CheckoutStepPayment
              paymentMethod={paymentMethod}
              amountEgp={activeTier.priceEgp}
              paymentConfig={paymentConfig}
              disabled={isSubmitting}
              onPaymentMethodChange={setPaymentMethod}
            />

            <CheckoutStepReceipt
              receiptFile={receiptFile}
              receiptPreviewUrl={receiptPreviewUrl}
              receiptError={fieldErrors.receipt}
              priceChangeWarning={priceChangeWarning}
              disabled={isSubmitting}
              step3CardRef={step3CardRef}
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
