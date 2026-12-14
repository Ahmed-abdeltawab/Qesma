"use client";

import * as React from "react";
import { AlertTriangle, Check, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatFileSize } from "../schemas";

interface CheckoutStepReceiptProps {
  receiptFile: File | null;
  receiptPreviewUrl: string | null;
  receiptError?: string;
  priceChangeWarning?: string;
  disabled?: boolean;
  step3CardRef: React.RefObject<HTMLElement | null>;
  dropzoneRef: React.RefObject<HTMLDivElement | null>;
  onSelectFile: (file: File | null) => void;
  onRemoveFile: () => void;
}

export function CheckoutStepReceipt({
  receiptFile,
  receiptPreviewUrl,
  receiptError,
  priceChangeWarning,
  disabled = false,
  step3CardRef,
  dropzoneRef,
  onSelectFile,
  onRemoveFile,
}: CheckoutStepReceiptProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = React.useState(false);
  const isCompleted = Boolean(receiptFile && receiptPreviewUrl);

  const openFilePicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const file = event.target.files?.[0] ?? null;
    if (file) {
      onSelectFile(file);
    }
    event.target.value = "";
  };

  const handleDragEnterOrOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0] ?? null;
    if (file) {
      onSelectFile(file);
    }
  };

  return (
    <section
      ref={step3CardRef}
      id="step3Card"
      tabIndex={-1}
      aria-labelledby="step3Title"
      className="qisma-glass-card rounded-(--qisma-radius-lg) p-5 focus:outline-none md:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex size-8 shrink-0 items-center justify-center rounded-full border font-[family-name:var(--font-num)] text-[0.9rem] font-bold transition-colors",
              isCompleted
                ? "border-(--mint-border) bg-(--cta-bg) text-(--cta-ink)"
                : "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
            )}
          >
            {isCompleted ? <Check className="size-4" strokeWidth={2.5} /> : "3"}
          </span>
          <h2
            id="step3Title"
            className="m-0 text-[1.0625rem] font-bold text-(--ink-primary)"
          >
            رفع لقطة شاشة إيصال التحويل
          </h2>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-full border border-(--track-badge-border) bg-(--track-badge-bg) px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-(--track-badge-ink)">
          مراجعة خلال دقائق
        </span>
      </div>

      <input
        ref={inputRef}
        id="receiptInput"
        type="file"
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        disabled={disabled}
        aria-describedby={receiptError ? "receiptError" : undefined}
        onChange={handleInputChange}
        className="sr-only"
      />

      {!receiptFile || !receiptPreviewUrl ? (
        <div
          ref={dropzoneRef}
          id="receiptDropzone"
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          aria-describedby={receiptError ? "receiptError" : undefined}
          aria-label="اضغط لاختيار صورة إيصال التحويل أو اسحبها هنا"
          onClick={openFilePicker}
          onKeyDown={(event) => {
            if (disabled) return;
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              openFilePicker();
            }
          }}
          onDragEnter={handleDragEnterOrOver}
          onDragOver={handleDragEnterOrOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "relative flex min-h-[184px] flex-col items-center justify-center gap-2.5 rounded-(--qisma-radius-md) border-[1.5px] border-dashed p-5 text-center transition-[border-color,background-color,box-shadow] duration-180 ease-(--ease-out)",
            disabled
              ? "cursor-not-allowed opacity-60"
              : "cursor-pointer",
            receiptError
              ? "border-(--danger-border) bg-(--danger-bg)"
              : isDragOver
                ? "border-(--qisma-accent) bg-(--mint-soft) shadow-[0_0_0_4px_var(--focus-ring)]"
                : "border-(--border-strong) bg-(--surface-subtle) hover:border-(--qisma-accent) hover:bg-(--mint-soft)"
          )}
        >
          <span
            aria-hidden="true"
            className="inline-flex size-12 items-center justify-center rounded-2xl border border-(--mint-border) bg-(--surface-pill-active) text-(--qisma-accent) shadow-(--icon-tile-shadow)"
          >
            <Upload className="size-[22px]" strokeWidth={2} />
          </span>
          <p className="mt-0.5 mb-0 text-[0.9375rem] font-semibold text-(--ink-primary)">
            اضغط لاختيار صورة الإيصال أو اسحبها هنا
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-[0.75rem] font-semibold text-(--ink-muted)">
            <span className="rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-2.5 py-0.5 font-[family-name:var(--font-num)]">
              PNG / JPG / WEBP
            </span>
            <span className="rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-2.5 py-0.5">
              بحد أقصى 4&nbsp;MB
            </span>
          </div>
        </div>
      ) : (
        <div
          onDragEnter={handleDragEnterOrOver}
          onDragOver={handleDragEnterOrOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "flex flex-col gap-3 rounded-(--qisma-radius-md) border p-4 transition-[border-color,background-color] duration-180 ease-(--ease-out)",
            receiptError
              ? "border-(--danger-border) bg-(--danger-bg)"
              : isDragOver
                ? "border-(--qisma-accent) bg-(--mint-soft)"
                : "border-(--mint-border) bg-(--surface-subtle)"
          )}
        >
          <div className="flex items-center gap-3.5">
            <div className="h-[92px] w-[72px] shrink-0 overflow-hidden rounded-[12px] border border-(--border-subtle) bg-(--canvas-soft) shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={receiptPreviewUrl}
                alt="معاينة إيصال التحويل"
                width={72}
                height={92}
                className="size-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-[3px] text-xs font-bold text-(--mint-ink)">
                <Check className="size-[13px]" strokeWidth={2.5} aria-hidden="true" />
                <span>تم إرفاق الإيصال</span>
              </span>
              <p
                dir="ltr"
                className="m-0 truncate text-right font-[family-name:var(--font-num)] text-sm font-semibold text-(--ink-primary) [unicode-bidi:isolate]"
              >
                {receiptFile.name}
              </p>
              <p className="mt-0.5 mb-0 font-[family-name:var(--font-num)] text-[0.78rem] text-(--ink-muted) tabular-nums">
                {formatFileSize(receiptFile.size)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={openFilePicker}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-4 text-[0.8125rem] font-semibold text-(--ink-secondary) transition-colors duration-180 ease-(--ease-out) hover:border-(--border-strong) hover:text-(--ink-primary) disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>تغيير الصورة</span>
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={onRemoveFile}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-4 text-[0.8125rem] font-semibold text-(--ink-secondary) transition-colors duration-180 ease-(--ease-out) hover:border-(--danger-border) hover:text-(--danger-ink) disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>حذف</span>
            </button>
          </div>
        </div>
      )}

      {priceChangeWarning && (
        <div
          role="status"
          className="mt-2.5 flex items-start gap-2 rounded-(--qisma-radius-sm) border border-(--status-pending-border) bg-(--status-pending-bg) px-3.5 py-2.5 text-[0.8125rem] font-semibold text-(--status-pending-ink)"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{priceChangeWarning}</span>
        </div>
      )}

      {receiptError && (
        <p
          id="receiptError"
          role="alert"
          className="mt-2.5 mb-0 text-[0.8rem] font-semibold text-(--danger-ink)"
        >
          {receiptError}
        </p>
      )}
    </section>
  );
}
