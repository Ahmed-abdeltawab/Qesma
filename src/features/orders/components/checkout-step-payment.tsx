"use client";

import * as React from "react";
import { Check, Copy, Info } from "lucide-react";
import { toast } from "sonner";
import type { PaymentMethod } from "@/db/schema";
import { copyToClipboard } from "@/lib/clipboard";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { PublicPaymentConfig } from "../types";

interface CheckoutStepPaymentProps {
  paymentMethod: PaymentMethod;
  amountEgp: number;
  paymentConfig: PublicPaymentConfig;
  disabled?: boolean;
  onPaymentMethodChange: (method: PaymentMethod) => void;
}

type CopyKey = "amount" | "instapay" | "vodafone";

export function CheckoutStepPayment({
  paymentMethod,
  amountEgp,
  paymentConfig,
  disabled = false,
  onPaymentMethodChange,
}: CheckoutStepPaymentProps) {
  const [copiedKey, setCopiedKey] = React.useState<CopyKey | null>(null);
  const resetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  React.useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async (key: CopyKey, value: string) => {
    const ok = await copyToClipboard(value);
    if (!ok) {
      toast.error("تعذر النسخ تلقائياً، يرجى النسخ يدوياً");
      return;
    }

    setCopiedKey(key);
    toast.success(`تم النسخ: ${value}`);

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 2000);
  };

  return (
    <section
      id="step2Card"
      aria-labelledby="step2Title"
      className="qisma-glass-card rounded-(--qisma-radius-lg) p-5 md:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-(--mint-border) bg-(--mint-soft) font-[family-name:var(--font-num)] text-[0.9rem] font-bold text-(--mint-ink)"
          >
            2
          </span>
          <h2
            id="step2Title"
            className="m-0 text-[1.0625rem] font-bold text-(--ink-primary)"
          >
            الدفع المحلي اليدوي
          </h2>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-full border border-(--track-badge-border) bg-(--track-badge-bg) px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-(--track-badge-ink)">
          تحويل فوري بالجنيه
        </span>
      </div>

      {/* Glass Segmented Switcher */}
      <div
        role="group"
        aria-label="اختر وسيلة الدفع"
        className="mb-4 grid grid-cols-2 gap-[5px] rounded-full border border-(--border-subtle) bg-(--surface-rail) p-[5px]"
      >
        <button
          type="button"
          disabled={disabled}
          aria-pressed={paymentMethod === "instapay"}
          onClick={() => onPaymentMethodChange("instapay")}
          className={cn(
            "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold transition-[background-color,color,box-shadow] duration-180 ease-(--ease-out) disabled:cursor-not-allowed disabled:opacity-60",
            paymentMethod === "instapay"
              ? "bg-(--surface-pill-active) text-(--ink-primary) shadow-[0_2px_8px_rgba(15,23,42,0.10)]"
              : "text-(--ink-muted) hover:text-(--ink-primary)"
          )}
        >
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full bg-[#7C3AED]"
          />
          <span dir="ltr">InstaPay</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-pressed={paymentMethod === "vodafone_cash"}
          onClick={() => onPaymentMethodChange("vodafone_cash")}
          className={cn(
            "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold transition-[background-color,color,box-shadow] duration-180 ease-(--ease-out) disabled:cursor-not-allowed disabled:opacity-60",
            paymentMethod === "vodafone_cash"
              ? "bg-(--surface-pill-active) text-(--ink-primary) shadow-[0_2px_8px_rgba(15,23,42,0.10)]"
              : "text-(--ink-muted) hover:text-(--ink-primary)"
          )}
        >
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full bg-[#E60000]"
          />
          <span>فودافون كاش</span>
        </button>
      </div>

      {/* Transfer Amount Banner */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-4">
        <div>
          <span className="mb-0.5 block text-[0.8rem] font-medium text-(--ink-muted)">
            المبلغ المطلوب تحويله
          </span>
          <div className="inline-flex items-baseline gap-1.5">
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] text-[1.85rem] leading-[1.1] font-bold text-(--ink-primary) tabular-nums [unicode-bidi:isolate]"
            >
              {formatEgp(amountEgp)}
            </span>
            <span className="text-[0.9375rem] font-semibold text-(--ink-secondary)">
              ج.م
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleCopy("amount", String(amountEgp))}
          className={cn(
            "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold whitespace-nowrap shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-[background-color,border-color,color,transform] duration-180 ease-(--ease-out) active:scale-[0.97]",
            copiedKey === "amount"
              ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
              : "border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-primary) hover:border-(--border-strong)"
          )}
        >
          {copiedKey === "amount" ? (
            <>
              <Check className="size-[15px]" strokeWidth={2.5} aria-hidden="true" />
              <span>تم النسخ</span>
            </>
          ) : (
            <>
              <Copy className="size-[15px]" strokeWidth={2} aria-hidden="true" />
              <span>نسخ المبلغ</span>
            </>
          )}
        </button>
      </div>

      {/* Transfer Details Panel */}
      {paymentMethod === "instapay" ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) px-3.5 py-3">
            <div className="min-w-0">
              <span className="mb-0.5 block text-[0.78rem] font-medium text-(--ink-muted)">
                عنوان التحويل (InstaPay IPA)
              </span>
              <span
                dir="ltr"
                className="block text-right font-[family-name:var(--font-num)] text-base font-bold break-all text-(--ink-primary) [unicode-bidi:isolate]"
              >
                {paymentConfig.instapayAddress}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                handleCopy("instapay", paymentConfig.instapayAddress)
              }
              className={cn(
                "inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold whitespace-nowrap shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-[background-color,border-color,color,transform] duration-180 ease-(--ease-out) active:scale-[0.97]",
                copiedKey === "instapay"
                  ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                  : "border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-primary) hover:border-(--border-strong)"
              )}
            >
              {copiedKey === "instapay" ? (
                <>
                  <Check className="size-[15px]" strokeWidth={2.5} aria-hidden="true" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="size-[15px]" strokeWidth={2} aria-hidden="true" />
                  <span>نسخ العنوان</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) px-3.5 py-3">
            <div className="min-w-0">
              <span className="mb-0.5 block text-[0.78rem] font-medium text-(--ink-muted)">
                اسم المستلم للتأكيد
              </span>
              <span
                dir="ltr"
                className="block text-right font-[family-name:var(--font-num)] text-base font-bold break-all text-(--ink-primary) [unicode-bidi:isolate]"
              >
                {paymentConfig.instapayRecipient}
              </span>
            </div>
          </div>

          <p className="m-0 flex items-start gap-2 rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-rail) px-3.5 py-3 text-[0.84rem] font-medium text-(--ink-secondary)">
            <Info
              className="mt-0.5 size-4 shrink-0 text-(--qisma-accent)"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>
              حوّل المبلغ بالظبط من تطبيق{" "}
              <strong dir="ltr">InstaPay</strong> واحفظ لقطة شاشة لإيصال
              التحويل.
            </span>
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) px-3.5 py-3">
            <div className="min-w-0">
              <span className="mb-0.5 block text-[0.78rem] font-medium text-(--ink-muted)">
                رقم محفظة فودافون كاش
              </span>
              <span
                dir="ltr"
                className="block text-right font-[family-name:var(--font-num)] text-base font-bold break-all text-(--ink-primary) [unicode-bidi:isolate]"
              >
                {paymentConfig.vodafoneCashDisplay}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                handleCopy("vodafone", paymentConfig.vodafoneCashNumber)
              }
              className={cn(
                "inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold whitespace-nowrap shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-[background-color,border-color,color,transform] duration-180 ease-(--ease-out) active:scale-[0.97]",
                copiedKey === "vodafone"
                  ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                  : "border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-primary) hover:border-(--border-strong)"
              )}
            >
              {copiedKey === "vodafone" ? (
                <>
                  <Check className="size-[15px]" strokeWidth={2.5} aria-hidden="true" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="size-[15px]" strokeWidth={2} aria-hidden="true" />
                  <span>نسخ الرقم</span>
                </>
              )}
            </button>
          </div>

          <p className="m-0 flex items-start gap-2 rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-rail) px-3.5 py-3 text-[0.84rem] font-medium text-(--ink-secondary)">
            <Info
              className="mt-0.5 size-4 shrink-0 text-(--qisma-accent)"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>حوّل المبلغ بالظبط واحفظ لقطة شاشة للإيصال.</span>
          </p>
        </div>
      )}
    </section>
  );
}
