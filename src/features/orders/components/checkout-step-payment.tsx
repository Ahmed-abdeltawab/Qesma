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

  const isInstapay = paymentMethod === "instapay";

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

      {/* Tactile Glass Payment Method Cards */}
      <div
        role="group"
        aria-label="اختر وسيلة الدفع"
        className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
      >
        <button
          type="button"
          disabled={disabled}
          aria-pressed={isInstapay}
          onClick={() => onPaymentMethodChange("instapay")}
          className={cn(
            "flex min-h-[64px] cursor-pointer items-center justify-between gap-3 rounded-(--qisma-radius-md) border p-3.5 text-start transition-[background-color,border-color,box-shadow] duration-180 ease-(--ease-out) disabled:cursor-not-allowed disabled:opacity-60",
            isInstapay
              ? "border-(--mint-border) bg-(--surface-pill-active) shadow-[0_6px_18px_-8px_rgba(0,125,85,0.22)] ring-1 ring-(--mint-border)"
              : "border-(--border-subtle) bg-(--surface-subtle) hover:border-(--border-strong)"
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              dir="ltr"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-(--brand-instapay-border) bg-(--brand-instapay-soft) font-[family-name:var(--font-num)] text-xs font-extrabold text-(--brand-instapay)"
            >
              IP
            </span>
            <div className="min-w-0">
              <span
                dir="ltr"
                className="block font-[family-name:var(--font-num)] text-sm font-bold text-(--ink-primary)"
              >
                InstaPay
              </span>
              <span className="block text-xs text-(--ink-muted)">
                تحويل بنكي فوري
              </span>
            </div>
          </div>

          <span
            aria-hidden="true"
            className={cn(
              "inline-flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
              isInstapay
                ? "border-(--qisma-accent) bg-(--qisma-accent) text-white"
                : "border-(--border-strong) bg-transparent"
            )}
          >
            {isInstapay && <Check className="size-3" strokeWidth={3} />}
          </span>
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-pressed={!isInstapay}
          onClick={() => onPaymentMethodChange("vodafone_cash")}
          className={cn(
            "flex min-h-[64px] cursor-pointer items-center justify-between gap-3 rounded-(--qisma-radius-md) border p-3.5 text-start transition-[background-color,border-color,box-shadow] duration-180 ease-(--ease-out) disabled:cursor-not-allowed disabled:opacity-60",
            !isInstapay
              ? "border-(--mint-border) bg-(--surface-pill-active) shadow-[0_6px_18px_-8px_rgba(0,125,85,0.22)] ring-1 ring-(--mint-border)"
              : "border-(--border-subtle) bg-(--surface-subtle) hover:border-(--border-strong)"
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              dir="ltr"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-(--brand-vodafone-border) bg-(--brand-vodafone-soft) font-[family-name:var(--font-num)] text-xs font-extrabold text-(--brand-vodafone)"
            >
              VF
            </span>
            <div className="min-w-0">
              <span className="block text-sm font-bold text-(--ink-primary)">
                فودافون كاش
              </span>
              <span className="block text-xs text-(--ink-muted)">
                محفظة إلكترونية
              </span>
            </div>
          </div>

          <span
            aria-hidden="true"
            className={cn(
              "inline-flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
              !isInstapay
                ? "border-(--qisma-accent) bg-(--qisma-accent) text-white"
                : "border-(--border-strong) bg-transparent"
            )}
          >
            {!isInstapay && <Check className="size-3" strokeWidth={3} />}
          </span>
        </button>
      </div>

      {/* Elevated Transfer Amount Ticket */}
      <div className="qisma-glass-featured mb-4 flex flex-wrap items-center justify-between gap-3 rounded-(--qisma-radius-md) p-4">
        <div>
          <span className="mb-0.5 block text-[0.8rem] font-semibold text-(--mint-ink)">
            المبلغ المطلوب تحويله بالضبط
          </span>
          <div className="inline-flex items-baseline gap-1.5">
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] text-[2rem] leading-[1.08] font-bold text-(--ink-primary) tabular-nums [unicode-bidi:isolate]"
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
            "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-4 text-[0.8125rem] font-semibold whitespace-nowrap shadow-[0_2px_6px_rgba(7,38,34,0.08)] transition-[background-color,border-color,color,transform] duration-180 ease-(--ease-out) active:scale-[0.97]",
            copiedKey === "amount"
              ? "qisma-copy-pulse border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
              : "border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-primary) hover:border-(--border-strong)"
          )}
        >
          {copiedKey === "amount" ? (
            <>
              <Check
                className="size-[15px] animate-in zoom-in-75 duration-150"
                strokeWidth={2.5}
                aria-hidden="true"
              />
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
      {isInstapay ? (
        <div className="flex flex-col gap-3">
          <div
            className={cn(
              "flex items-center justify-between gap-3 rounded-(--qisma-radius-md) border bg-(--surface-subtle) px-3.5 py-3 transition-colors duration-200",
              copiedKey === "instapay"
                ? "border-(--mint-border)"
                : "border-(--border-subtle)"
            )}
          >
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
                "inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold whitespace-nowrap shadow-[0_1px_3px_rgba(7,38,34,0.06)] transition-[background-color,border-color,color,transform] duration-180 ease-(--ease-out) active:scale-[0.97]",
                copiedKey === "instapay"
                  ? "qisma-copy-pulse border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                  : "border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-primary) hover:border-(--border-strong)"
              )}
            >
              {copiedKey === "instapay" ? (
                <>
                  <Check
                    className="size-[15px] animate-in zoom-in-75 duration-150"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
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
          <div
            className={cn(
              "flex items-center justify-between gap-3 rounded-(--qisma-radius-md) border bg-(--surface-subtle) px-3.5 py-3 transition-colors duration-200",
              copiedKey === "vodafone"
                ? "border-(--mint-border)"
                : "border-(--border-subtle)"
            )}
          >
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
                "inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold whitespace-nowrap shadow-[0_1px_3px_rgba(7,38,34,0.06)] transition-[background-color,border-color,color,transform] duration-180 ease-(--ease-out) active:scale-[0.97]",
                copiedKey === "vodafone"
                  ? "qisma-copy-pulse border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                  : "border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-primary) hover:border-(--border-strong)"
              )}
            >
              {copiedKey === "vodafone" ? (
                <>
                  <Check
                    className="size-[15px] animate-in zoom-in-75 duration-150"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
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
