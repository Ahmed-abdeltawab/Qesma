"use client";

import * as React from "react";
import {
  CheckCircle2,
  Copy,
  ImagePlus,
  Loader2,
  MailCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ResponsiveGlassSheet } from "@/components/shared/responsive-glass-sheet";
import { ServiceIcon } from "@/components/shared/service-icon";
import { copyToClipboard } from "@/lib/clipboard";
import {
  formatFileSize,
  validateImageFileClient,
} from "@/lib/image-file-validation";
import type { MarkInviteSentResponse, OwnerIncomingOrder } from "../types";

interface OwnerMarkInviteSheetProps {
  order: OwnerIncomingOrder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMarkedSent: (updatedOrder: OwnerIncomingOrder) => void;
}

function OwnerMarkInviteContent({
  order,
  onOpenChange,
  onMarkedSent,
}: {
  order: OwnerIncomingOrder;
  onOpenChange: (open: boolean) => void;
  onMarkedSent: (updatedOrder: OwnerIncomingOrder) => void;
}) {
  const [proofFile, setProofFile] = React.useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = React.useState<string | null>(
    null
  );
  const [proofError, setProofError] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const previewUrlRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    previewUrlRef.current = proofPreviewUrl;
  }, [proofPreviewUrl]);

  React.useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    const ok = await copyToClipboard(order.subscriberEmail);
    if (ok) {
      toast.success("تم نسخ إيميل المشترك");
    } else {
      toast.error("تعذر النسخ تلقائياً، يرجى نسخ الإيميل يدوياً.");
    }
  };

  const handleSelectProof = (file: File | null) => {
    if (!file) return;
    const err = validateImageFileClient(file, "صورة إثبات إرسال الدعوة");
    if (err) {
      setProofError(err);
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    setProofFile(file);
    setProofPreviewUrl(URL.createObjectURL(file));
    setProofError(null);
  };

  const handleRemoveProof = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    setProofFile(null);
    setProofPreviewUrl(null);
    setProofError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const formData = new FormData();
      if (proofFile) {
        formData.set("proof", proofFile);
      }

      const response = await fetch(
        `/api/owner-listings/orders/${encodeURIComponent(order.id)}/mark-invite-sent`,
        {
          method: "POST",
          body: formData,
        }
      );

      const payload = (await response
        .json()
        .catch(() => null)) as MarkInviteSentResponse | null;

      if (!response.ok || !payload || !payload.ok) {
        const message =
          (payload && !payload.ok ? payload.error : null) ||
          "تعذر تأكيد إرسال الدعوة حالياً. يرجى المحاولة مرة أخرى.";
        setSubmitError(message);
        toast.error(message);
        return;
      }

      toast.success("تم تسجيل إرسال الدعوة وإشعار المشترك للتأكيد");
      onMarkedSent(payload.order);
      onOpenChange(false);
    } catch {
      const message = "حدث خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ResponsiveGlassSheet
      open={true}
      onOpenChange={onOpenChange}
      title="تأكيد إرسال الدعوة"
      description={`الطلب ${order.orderCode} — ${order.planName}`}
      className="md:w-[min(560px,calc(100vw-48px))]"
      headerContent={
        <div className="flex items-center gap-3">
          <ServiceIcon
            iconKey={order.planIconKey}
            className="size-11 rounded-2xl"
          />
          <div className="min-w-0">
            <h2 className="m-0 text-base font-bold text-(--ink-primary)">
              تأكيد إرسال الدعوة
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-(--ink-muted)">
              <span
                dir="ltr"
                className="font-[family-name:var(--font-num)] font-semibold text-(--ink-secondary) [unicode-bidi:isolate]"
              >
                {order.orderCode}
              </span>{" "}
              · {order.planName}
            </p>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 rounded-(--qisma-radius-md) border border-(--mint-border) bg-(--mint-soft) p-4">
          <span className="text-xs font-bold text-(--mint-ink)">
            أرسل الدعوة العائلية الرسمية إلى هذا الإيميل:
          </span>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-pill-active) px-3 py-2">
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] text-sm font-bold break-all text-(--ink-primary) [unicode-bidi:isolate]"
            >
              {order.subscriberEmail}
            </span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3 text-xs font-bold text-(--ink-primary) transition-colors hover:border-(--qisma-accent)"
            >
              <Copy className="size-3.5" aria-hidden="true" />
              <span>نسخ الإيميل</span>
            </button>
          </div>
          <p className="m-0 text-xs leading-relaxed text-(--ink-secondary)">
            بعد إرسال الدعوة من إعدادات عائلتك، اضغط «تأكيد إرسال الدعوة» بالأسفل
            لتنبيه المشترك. يبدأ ضمان الـ 30 يوماً عند تأكيد المشترك (أو تلقائياً
            بعد 48 ساعة).
          </p>
        </div>

        {/* Optional Invite Proof Upload */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="invite-proof-input"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              صورة إثبات إرسال الدعوة
            </label>
            <span className="rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-2.5 py-0.5 text-[0.72rem] font-medium text-(--ink-muted)">
              اختياري (موصى به)
            </span>
          </div>

          <input
            ref={fileInputRef}
            id="invite-proof-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            disabled={isSubmitting}
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              handleSelectProof(file);
            }}
          />

          {proofFile && proofPreviewUrl ? (
            <div className="flex flex-col gap-2.5 rounded-(--qisma-radius-md) border border-(--border-subtle) bg-(--surface-subtle) p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={proofPreviewUrl}
                alt="معاينة صورة إثبات إرسال الدعوة"
                className="max-h-48 w-full rounded-xl object-contain"
              />
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-1.5 text-(--mint-ink)">
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate font-semibold">{proofFile.name}</span>
                  <span
                    dir="ltr"
                    className="shrink-0 font-[family-name:var(--font-num)] text-(--ink-muted)"
                  >
                    ({formatFileSize(proofFile.size)})
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleRemoveProof}
                  className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-(--danger-border) bg-(--danger-bg) px-2.5 font-bold text-(--danger-ink)"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  <span>إزالة</span>
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-24 w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-(--qisma-radius-md) border border-dashed border-(--border-strong) bg-(--surface-subtle) px-4 py-5 text-center transition-colors hover:border-(--qisma-accent) hover:bg-(--mint-soft)/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ImagePlus
                className="size-6 text-(--qisma-accent)"
                aria-hidden="true"
              />
              <span className="text-xs font-bold text-(--ink-primary)">
                ارفق لقطة شاشة تُظهر الدعوة المُرسلة (PNG / JPG / WEBP)
              </span>
              <span className="text-[0.72rem] text-(--ink-muted)">
                تساعدك في حماية حقك لو حصل أي نزاع · بحد أقصى 4 ميجابايت
              </span>
            </button>
          )}

          {proofError && (
            <p
              role="alert"
              className="m-0 text-xs font-semibold text-(--danger-ink)"
            >
              {proofError}
            </p>
          )}
        </div>

        {submitError && (
          <p
            role="alert"
            className="m-0 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-3 py-2 text-xs font-semibold text-(--danger-ink)"
          >
            {submitError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-(--border-subtle) pt-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
            className="qisma-btn-ghost min-h-11 px-4 text-sm font-semibold disabled:opacity-60"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="qisma-btn-primary min-h-11 px-5 text-sm font-bold disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>جاري التأكيد…</span>
              </>
            ) : (
              <>
                <MailCheck className="size-4" aria-hidden="true" />
                <span>تأكيد إرسال الدعوة</span>
              </>
            )}
          </button>
        </div>
      </form>
    </ResponsiveGlassSheet>
  );
}

export function OwnerMarkInviteSheet({
  order,
  open,
  onOpenChange,
  onMarkedSent,
}: OwnerMarkInviteSheetProps) {
  if (!open || !order) {
    return null;
  }

  return (
    <OwnerMarkInviteContent
      key={order.id}
      order={order}
      onOpenChange={onOpenChange}
      onMarkedSent={onMarkedSent}
    />
  );
}
