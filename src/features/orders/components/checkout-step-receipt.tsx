"use client";

import * as React from "react";
import { Check, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatFileSize } from "../schemas";

interface CheckoutStepReceiptProps {
  receiptFile: File | null;
  receiptPreviewUrl: string | null;
  receiptError?: string;
  dropzoneRef: React.RefObject<HTMLDivElement | null>;
  onSelectFile: (file: File | null) => void;
  onRemoveFile: () => void;
}

export function CheckoutStepReceipt({
  receiptFile,
  receiptPreviewUrl,
  receiptError,
  dropzoneRef,
  onSelectFile,
  onRemoveFile,
}: CheckoutStepReceiptProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = React.useState(false);

  const openFilePicker = () => {
    inputRef.current?.click();
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (file) {
      onSelectFile(file);
    }
    event.target.value = "";
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    if (file) {
      onSelectFile(file);
    }
  };

  return (
    <section
      id="step3Card"
      aria-labelledby="step3Title"
      className="qisma-glass-card rounded-(--qisma-radius-lg) p-5 md:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-(--mint-border) bg-(--mint-soft) font-[family-name:var(--font-num)] text-[0.9rem] font-bold text-(--mint-ink)"
          >
            3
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
        accept="image/png,image/jpeg,image/webp"
        onChange={handleInputChange}
        className="sr-only"
      />

      {!receiptFile || !receiptPreviewUrl ? (
        <div
          ref={dropzoneRef}
          id="receiptDropzone"
          role="button"
          tabIndex={0}
          aria-label="اضغط لاختيار صورة إيصال التحويل أو اسحبها هنا"
          onClick={openFilePicker}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              openFilePicker();
            }
          }}
          onDragEnter={(event) => {
            event.preventDefault();
            setIsDragOver(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setIsDragOver(false);
          }}
          onDrop={handleDrop}
          className={cn(
            "relative flex min-h-[172px] cursor-pointer flex-col items-center justify-center gap-2 rounded-(--qisma-radius-md) border-[1.5px] border-dashed p-5 text-center transition-[border-color,background-color] duration-180 ease-(--ease-out)",
            receiptError
              ? "border-(--danger-border) bg-(--danger-bg)"
              : isDragOver
                ? "border-(--qisma-accent) bg-(--mint-soft)"
                : "border-(--border-strong) bg-(--surface-subtle) hover:border-(--qisma-accent) hover:bg-(--mint-soft)"
          )}
        >
          <span
            aria-hidden="true"
            className="inline-flex size-12 items-center justify-center rounded-[14px] border border-(--border-subtle) bg-(--surface-pill-active) text-(--qisma-accent) shadow-(--icon-tile-shadow)"
          >
            <Upload className="size-[22px]" strokeWidth={2} />
          </span>
          <p className="mt-1 mb-0 text-[0.9375rem] font-semibold text-(--ink-primary)">
            اضغط لاختيار صورة الإيصال أو اسحبها هنا
          </p>
          <p className="m-0 text-[0.8rem] text-(--ink-muted)">
            PNG أو JPG أو WEBP — بحد أقصى 4 ميجابايت
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-(--qisma-radius-md) border border-(--mint-border) bg-(--surface-subtle) p-4">
          <div className="flex items-center gap-3">
            <div className="h-[92px] w-[72px] shrink-0 overflow-hidden rounded-[12px] border border-(--border-subtle) bg-(--canvas-soft)">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={receiptPreviewUrl}
                alt="معاينة إيصال التحويل"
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
              <p className="mt-0.5 mb-0 font-[family-name:var(--font-num)] text-[0.78rem] text-(--ink-muted)">
                {formatFileSize(receiptFile.size)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openFilePicker}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-3.5 text-[0.8125rem] font-semibold text-(--ink-secondary) transition-colors duration-180 ease-(--ease-out) hover:border-(--border-strong) hover:text-(--ink-primary)"
            >
              <span>تغيير الصورة</span>
            </button>

            <button
              type="button"
              onClick={onRemoveFile}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-3.5 text-[0.8125rem] font-semibold text-(--ink-secondary) transition-colors duration-180 ease-(--ease-out) hover:border-(--danger-border) hover:text-(--danger-ink)"
            >
              <span>حذف</span>
            </button>
          </div>
        </div>
      )}

      {receiptError && (
        <p
          id="receiptError"
          className="mt-2.5 mb-0 text-[0.8rem] font-semibold text-(--danger-ink)"
        >
          {receiptError}
        </p>
      )}
    </section>
  );
}
