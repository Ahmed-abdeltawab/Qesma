"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, ChevronDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ServiceIcon } from "@/components/shared/service-icon";
import type { PaymentMethod, TierKey } from "@/db/schema";
import { formatEgp } from "@/lib/formatters";
import { saveRecentOrder } from "@/lib/recent-orders";
import { cn } from "@/lib/utils";
import { recordCheckoutStartedAction } from "../actions";
import {
  validateCustomerEmailClient,
  validateReceiptFileClient,
} from "../schemas";
import { getServiceRestrictionsForPlan } from "../service-restrictions";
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
  plan: CheckoutPlanOption;
  initialTierKey: TierKey;
  accountEmail: string;
  initialEmail?: string;
  selectedListing: {
    id: string;
    ownerFirstName: string;
  };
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

function writeSubmittedOrderSnapshot(
  stored: StoredSubmittedOrder | null
): void {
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
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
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
  plan: activePlan,
  initialTierKey,
  accountEmail,
  initialEmail = "",
  selectedListing,
  paymentConfig,
}: CheckoutExperienceProps) {
  const router = useRouter();

  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod>("instapay");
  const [mobileSummaryOpen, setMobileSummaryOpen] = React.useState(false);
  const [listingUnavailableError, setListingUnavailableError] = React.useState<
    string | null
  >(null);

  const storedSubmission = React.useSyncExternalStore(
    subscribeSubmittedOrder,
    getSubmittedOrderSnapshot,
    getServerSubmittedOrderSnapshot
  );

  const [email, setEmail] = React.useState(initialEmail);
  const [restrictionsAccepted, setRestrictionsAccepted] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<OrderFieldErrors>({});

  const [receiptFile, setReceiptFile] = React.useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = React.useState<
    string | null
  >(null);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  const emailInputRef = React.useRef<HTMLInputElement | null>(null);
  const restrictionsCheckboxRef = React.useRef<HTMLInputElement | null>(null);
  const step3CardRef = React.useRef<HTMLElement | null>(null);
  const dropzoneRef = React.useRef<HTMLDivElement | null>(null);
  const previewUrlRef = React.useRef<string | null>(null);
  const submittingRef = React.useRef(false);
  const idempotencyKeyRef = React.useRef<string>(generateClientUuid());

  const activeTier: CheckoutTierOption = React.useMemo(
    () =>
      activePlan.tiers.find((t) => t.tierKey === initialTierKey) ??
      activePlan.tiers.find((t) => t.tierKey === activePlan.defaultTierKey) ??
      activePlan.tiers[0],
    [activePlan, initialTierKey]
  );

  const serviceRestrictions = React.useMemo(
    () => getServiceRestrictionsForPlan(activePlan.slug),
    [activePlan.slug]
  );
  const requiresRestrictionsAck = Boolean(
    serviceRestrictions?.requireAcknowledgement
  );

  const recoveredSubmission =
    storedSubmission && storedSubmission.order.planSlug === activePlan.slug
      ? storedSubmission
      : null;

  const activeSubmittedOrder = recoveredSubmission?.order ?? null;
  const activeSubmittedReceiptName =
    recoveredSubmission?.receiptName || "receipt.png";
  const isBusy = isSubmitting || isRedirecting;

  const isStep1Complete = React.useMemo(
    () =>
      email.trim().length > 0 &&
      !validateCustomerEmailClient(email) &&
      (!requiresRestrictionsAck || restrictionsAccepted),
    [email, requiresRestrictionsAck, restrictionsAccepted]
  );
  const isStep3Complete = Boolean(receiptFile && receiptPreviewUrl);
  const hasUnsavedChanges =
    (email.trim().toLowerCase() !== accountEmail.trim().toLowerCase() ||
      receiptFile !== null) &&
    !activeSubmittedOrder &&
    !isBusy;

  React.useEffect(() => {
    if (!hasUnsavedChanges) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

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
  }, [
    activePlan.slug,
    activeTier.tierKey,
    email,
    paymentMethod,
    receiptFile,
    selectedListing.id,
  ]);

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
      planSlug: activePlan.slug,
      tierKey: activeTier.tierKey,
      sessionId,
    });
  }, [activePlan.slug, activeTier.tierKey]);

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (fieldErrors.customerEmail) {
      const nextErr = validateCustomerEmailClient(value);
      setFieldErrors((prev) => ({ ...prev, customerEmail: nextErr }));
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

  const handleStartNewOrder = () => {
    writeSubmittedOrderSnapshot(null);
    try {
      window.sessionStorage.removeItem(CHECKOUT_STARTED_SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
    handleRemoveReceipt();
    setIsRedirecting(false);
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
    if (errors.restrictionsAccepted && restrictionsCheckboxRef.current) {
      restrictionsCheckboxRef.current.focus();
      restrictionsCheckboxRef.current.scrollIntoView({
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
    if (submittingRef.current || isRedirecting || listingUnavailableError) {
      return;
    }

    const emailErr = validateCustomerEmailClient(email);
    const restrictionsErr =
      requiresRestrictionsAck && !restrictionsAccepted
        ? "يرجى التأكيد أن حسابك يستوفي شروط الخدمة."
        : undefined;
    const receiptErr = validateReceiptFileClient(receiptFile) ?? undefined;

    if (emailErr || restrictionsErr || receiptErr || !receiptFile) {
      const nextErrors: OrderFieldErrors = {
        customerEmail: emailErr,
        restrictionsAccepted: restrictionsErr,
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
    const timeoutId = setTimeout(
      () => controller.abort(),
      ORDER_SUBMIT_TIMEOUT_MS
    );

    try {
      const formData = new FormData();
      formData.set("planSlug", activePlan.slug);
      formData.set("tierKey", activeTier.tierKey);
      formData.set("customerEmail", email.trim());
      formData.set("paymentMethod", paymentMethod);
      formData.set("expectedAmountEgp", String(activeTier.priceEgp));
      formData.set("ownerListingId", selectedListing.id);
      formData.set("idempotencyKey", idempotencyKeyRef.current);
      formData.set("sessionId", getOrCreateSessionId());
      formData.set(
        "restrictionsAccepted",
        restrictionsAccepted ? "true" : "false"
      );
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

      if (
        !response.ok ||
        !payload ||
        !("order" in payload) ||
        !payload.order
      ) {
        const errPayload = payload as CreateOrderErrorResponse | null;
        if (response.status === 401) {
          const qs = new URLSearchParams({
            plan: activePlan.slug,
            tier: activeTier.tierKey,
            listing: selectedListing.id,
          });
          toast.error(
            "انتهت جلسة تسجيل الدخول. يرجى تسجيل الدخول بحساب Google."
          );
          router.push(
            `/login?next=${encodeURIComponent(`/checkout?${qs.toString()}`)}`
          );
          return;
        }
        if (response.status === 409) {
          if (errPayload?.code === "LISTING_FULL_OR_UNAVAILABLE") {
            const msg =
              errPayload.error ||
              "عذراً، اكتملت مقاعد هذه المجموعة للتو. يرجى اختيار مجموعة أخرى متاحة.";
            setListingUnavailableError(msg);
            toast.error(msg);
            return;
          }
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

      setIsRedirecting(true);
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

  const progressSteps = [
    {
      num: "1",
      label: "بيانات الدعوة",
      done: isStep1Complete,
      href: "#step1Card",
    },
    {
      num: "2",
      label: "الدفع المحلي",
      done: true,
      href: "#step2Card",
    },
    {
      num: "3",
      label: "إيصال التحويل",
      done: isStep3Complete,
      href: "#step3Card",
    },
  ];

  return (
    <>
      <section id="checkoutView" aria-labelledby="checkoutHeading">
        <div className="mb-5 flex flex-col items-start gap-2">
          <div className="qisma-glass-card inline-flex items-center gap-2 rounded-full border-(--mint-border) px-3.5 py-1.5 text-[0.8125rem] font-semibold text-(--mint-ink)">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full bg-(--accent-bright) shadow-[0_0_0_3px_var(--mint-soft)]"
            />
            <span>دفع محلي بالجنيه · محمي بضمان قِسمة (Escrow)</span>
          </div>

          <h1
            id="checkoutHeading"
            className="m-0 text-[clamp(1.45rem,3vw,2rem)] leading-[1.22] font-bold tracking-[-0.015em] text-(--ink-primary)"
          >
            إتمام الاشتراك
          </h1>

          <p className="m-0 text-[0.9375rem] text-(--ink-secondary)">
            انضمام إلى مجموعة {selectedListing.ownerFirstName} — يرسل المالك
            الدعوة خلال 24 ساعة بعد التحقق من الدفع
          </p>
        </div>

        {/* Live 3-Step Progress Strip */}
        <nav
          aria-label="تقدم خطوات الطلب"
          className="qisma-glass-card mb-4 grid grid-cols-3 gap-1.5 rounded-(--qisma-radius-md) p-1.5 sm:mb-5"
        >
          {progressSteps.map((step) => (
            <a
              key={step.num}
              href={step.href}
              className={cn(
                "flex min-h-10 items-center justify-center gap-1.5 rounded-(--qisma-radius-sm) px-2 text-xs font-semibold transition-colors sm:text-[0.8125rem]",
                step.done
                  ? "bg-(--mint-soft) text-(--mint-ink)"
                  : "text-(--ink-muted) hover:text-(--ink-primary)"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "inline-flex size-5 shrink-0 items-center justify-center rounded-full font-[family-name:var(--font-num)] text-[0.72rem] font-bold",
                  step.done
                    ? "bg-(--cta-bg) text-(--cta-ink)"
                    : "border border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-secondary)"
                )}
              >
                {step.done ? (
                  <Check className="size-3" strokeWidth={2.8} />
                ) : (
                  step.num
                )}
              </span>
              <span className="truncate">{step.label}</span>
            </a>
          ))}
        </nav>

        {listingUnavailableError && (
          <div
            role="alert"
            className="mb-4 flex flex-col gap-3 rounded-(--qisma-radius-md) border border-(--danger-border) bg-(--danger-bg) px-4 py-3.5 text-sm font-semibold text-(--danger-ink) sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{listingUnavailableError}</span>
            </div>
            <Link
              href={`/plans/${encodeURIComponent(activePlan.slug)}`}
              className="qisma-btn-primary min-h-10 shrink-0 px-4 text-xs font-bold no-underline"
            >
              اختيار مجموعة أخرى
            </Link>
          </div>
        )}

        {/* Mobile-First Collapsible Compact Order Summary (< lg) */}
        <div className="mb-4 lg:hidden">
          <div className="qisma-glass-featured rounded-(--qisma-radius-md) p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <ServiceIcon
                  iconKey={activePlan.iconKey}
                  className="size-10 rounded-xl"
                />
                <div className="min-w-0">
                  <p
                    dir="ltr"
                    className="m-0 truncate text-right font-[family-name:var(--font-num)] text-sm font-bold text-(--ink-primary) [unicode-bidi:isolate]"
                  >
                    {activePlan.name}
                  </p>
                  <p className="m-0 text-xs font-medium text-(--ink-muted)">
                    مجموعة {selectedListing.ownerFirstName} ·{" "}
                    <span className="font-[family-name:var(--font-num)] font-bold text-(--ink-primary) tabular-nums">
                      {formatEgp(activeTier.priceEgp)} ج.م
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-expanded={mobileSummaryOpen}
                aria-controls="mobileSummaryPanel"
                onClick={() => setMobileSummaryOpen((prev) => !prev)}
                className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-3 text-xs font-semibold text-(--ink-primary)"
              >
                <span>{mobileSummaryOpen ? "إخفاء" : "التفاصيل"}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "size-3.5 transition-transform duration-200",
                    mobileSummaryOpen && "rotate-180"
                  )}
                />
              </button>
            </div>

            {mobileSummaryOpen && (
              <div
                id="mobileSummaryPanel"
                className="mt-3 border-t border-(--border-subtle) pt-3"
              >
                <OrderSummaryCard
                  activePlan={activePlan}
                  activeTier={activeTier}
                  selectedGroupName={selectedListing.ownerFirstName}
                  isSubmitting={isBusy || Boolean(listingUnavailableError)}
                  hideDesktopSubmit={true}
                />
              </div>
            )}
          </div>
        </div>

        <form
          id="checkoutForm"
          noValidate
          onSubmit={handleFormSubmit}
          className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(350px,0.9fr)] lg:items-start lg:gap-6"
        >
          <div className="flex flex-col gap-4 lg:gap-5">
            <CheckoutStepDetails
              planSlug={activePlan.slug}
              accountEmail={accountEmail}
              email={email}
              emailError={fieldErrors.customerEmail}
              restrictionsAccepted={restrictionsAccepted}
              restrictionsError={fieldErrors.restrictionsAccepted}
              isCompleted={isStep1Complete}
              disabled={isBusy}
              emailInputRef={emailInputRef}
              restrictionsCheckboxRef={restrictionsCheckboxRef}
              onEmailChange={handleEmailChange}
              onEmailBlur={() =>
                setFieldErrors((prev) => ({
                  ...prev,
                  customerEmail: validateCustomerEmailClient(email),
                }))
              }
              onRestrictionsAcceptedChange={(accepted) => {
                setRestrictionsAccepted(accepted);
                if (accepted && fieldErrors.restrictionsAccepted) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    restrictionsAccepted: undefined,
                  }));
                }
              }}
            />

            <CheckoutStepPayment
              paymentMethod={paymentMethod}
              amountEgp={activeTier.priceEgp}
              paymentConfig={paymentConfig}
              disabled={isBusy}
              onPaymentMethodChange={setPaymentMethod}
            />

            <CheckoutStepReceipt
              receiptFile={receiptFile}
              receiptPreviewUrl={receiptPreviewUrl}
              receiptError={fieldErrors.receipt}
              disabled={isBusy}
              step3CardRef={step3CardRef}
              dropzoneRef={dropzoneRef}
              onSelectFile={handleSelectReceipt}
              onRemoveFile={handleRemoveReceipt}
            />
          </div>

          <aside
            aria-label="ملخص الطلب"
            className="hidden lg:sticky lg:top-24 lg:block"
          >
            <OrderSummaryCard
              activePlan={activePlan}
              activeTier={activeTier}
              selectedGroupName={selectedListing.ownerFirstName}
              isSubmitting={isBusy || Boolean(listingUnavailableError)}
            />
          </aside>
        </form>
      </section>

      {/* Mobile Sticky Bottom Summary / Confirm Bar (< 1024px) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-(--glass-card-border) bg-(--glass-nav-scrolled-bg) px-4 pt-2.5 pb-[calc(12px+env(safe-area-inset-bottom,0px))] shadow-[0_-10px_30px_-12px_rgba(7,38,34,0.2)] backdrop-blur-[24px] lg:hidden">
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
            disabled={isBusy || Boolean(listingUnavailableError)}
            onClick={() => void submitOrder()}
            className="qisma-btn-primary min-h-12 flex-1 px-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isBusy ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>
                  {isRedirecting
                    ? "جاري التحويل لصفحة التتبع…"
                    : "جاري الإرسال…"}
                </span>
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
