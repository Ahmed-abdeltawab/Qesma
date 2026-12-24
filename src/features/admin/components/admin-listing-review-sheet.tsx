"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Expand,
  ExternalLink,
  ImageOff,
  Loader2,
  Pause,
  Phone,
  Play,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { ResponsiveGlassSheet } from "@/components/shared/responsive-glass-sheet";
import { ServiceIcon } from "@/components/shared/service-icon";
import type { OwnerListingStatus } from "@/db/schema";
import { copyToClipboard } from "@/lib/clipboard";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { reviewOwnerListingAction } from "../actions";
import type { AdminOwnerListingItem } from "../types";

const LISTING_REJECTION_PRESETS = [
  "الصورة غير واضحة",
  "لا تظهر الباقة العائلية النشطة",
  "الخدمة غير مطابقة للباقة المختارة",
  "صورة قديمة أو الاشتراك منتهي",
] as const;

const LISTING_STATUS_META: Record<
  OwnerListingStatus,
  { label: string; className: string }
> = {
  pending_review: {
    label: "قيد المراجعة",
    className:
      "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)",
  },
  active: {
    label: "نشط",
    className: "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)",
  },
  full: {
    label: "مكتمل",
    className:
      "border-(--status-info-border) bg-(--status-info-bg) text-(--status-info-ink)",
  },
  paused: {
    label: "متوقف",
    className:
      "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-secondary)",
  },
  rejected: {
    label: "مرفوض",
    className:
      "border-(--danger-border) bg-(--danger-bg) text-(--danger-ink)",
  },
};

function formatDateTimeArabic(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function buildWhatsappHref(e164: string): string {
  const digits = e164.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}`;
}

interface AdminListingReviewSheetProps {
  listing: AdminOwnerListingItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onListingUpdated: (updated: AdminOwnerListingItem) => void;
}

function AdminListingReviewContent({
  listing,
  onListingUpdated,
}: {
  listing: AdminOwnerListingItem;
  onListingUpdated: (updated: AdminOwnerListingItem) => void;
}) {
  const [adminNote, setAdminNote] = React.useState(
    () => listing.adminNote ?? ""
  );
  const [rejectionReason, setRejectionReason] = React.useState(
    () => listing.rejectionReason ?? ""
  );
  const [showRejectBox, setShowRejectBox] = React.useState(false);
  const [busyDecision, setBusyDecision] = React.useState<
    "approve" | "reject" | "pause" | null
  >(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const [proofState, setProofState] = React.useState<
    "loading" | "ready" | "error"
  >(() => (listing.hasProof && listing.proofUrl ? "loading" : "error"));
  const [proofReloadKey, setProofReloadKey] = React.useState(0);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [copiedField, setCopiedField] = React.useState<string | null>(null);

  const statusMeta = LISTING_STATUS_META[listing.status];
  const proofSrc =
    listing.hasProof && listing.proofUrl
      ? `${listing.proofUrl}?v=${proofReloadKey}`
      : null;

  const handleCopy = async (field: string, value: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedField(field);
      toast.success("تم النسخ");
      window.setTimeout(() => setCopiedField(null), 1500);
    } else {
      toast.error("تعذر النسخ");
    }
  };

  const handleDecision = async (decision: "approve" | "reject" | "pause") => {
    setActionError(null);

    if (decision === "reject" && rejectionReason.trim().length < 3) {
      setActionError("يرجى كتابة سبب الرفض (3 أحرف على الأقل) ليظهر للمالك.");
      return;
    }

    setBusyDecision(decision);
    try {
      const result = await reviewOwnerListingAction({
        listingId: listing.id,
        decision,
        rejectionReason:
          decision === "reject" ? rejectionReason.trim() : undefined,
        adminNote: adminNote.trim() || null,
      });

      if (!result.ok) {
        setActionError(result.error);
        toast.error(result.error);
        return;
      }

      onListingUpdated(result.listing);
      setShowRejectBox(false);
      toast.success(
        decision === "approve"
          ? "تمت الموافقة ونشر العرض للمشتركين"
          : decision === "reject"
            ? "تم رفض العرض وحفظ السبب"
            : "تم إيقاف العرض مؤقتاً"
      );
    } catch {
      const msg = "تعذر تنفيذ القرار. يرجى المحاولة مجدداً.";
      setActionError(msg);
      toast.error(msg);
    } finally {
      setBusyDecision(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Summary Row */}
      <div className="flex items-start gap-3">
        <ServiceIcon iconKey={listing.planIconKey} className="size-11 rounded-xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              dir="ltr"
              className="text-right font-[family-name:var(--font-num)] text-base font-bold text-(--ink-primary) [unicode-bidi:isolate]"
            >
              {listing.planName}
            </span>
            <span
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-xs font-bold",
                statusMeta.className
              )}
            >
              {statusMeta.label}
            </span>
            {listing.status === "paused" && listing.pausedByAdmin && (
              <span className="inline-flex items-center gap-1 rounded-full border border-(--status-pending-border) bg-(--status-pending-bg) px-2.5 py-0.5 text-[0.7rem] font-bold text-(--status-pending-ink)">
                <Pause className="size-3" aria-hidden="true" />
                <span>موقوف من الإدارة</span>
              </span>
            )}
          </div>
          <p className="mt-1 mb-0 text-xs text-(--ink-muted)">
            المالك: <strong className="text-(--ink-secondary)">{listing.ownerDisplayName}</strong> · أُضيف {formatDateTimeArabic(listing.createdAt)}
          </p>
        </div>
      </div>

      {/* Proof Image Card */}
      <section aria-label="صورة إثبات الاشتراك" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-(--ink-primary)">
            <ShieldCheck className="size-4 text-(--qisma-accent)" />
            <span>صورة إثبات الاشتراك</span>
          </span>
          {proofSrc && proofState === "ready" && (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-2.5 text-[0.72rem] font-semibold text-(--ink-secondary) hover:text-(--qisma-accent)"
            >
              <Expand className="size-3.5" aria-hidden="true" />
              <span>تكبير</span>
            </button>
          )}
        </div>

        {!listing.hasProof || !proofSrc ? (
          <div className="qisma-glass-recessed flex flex-col items-center justify-center gap-2 rounded-(--qisma-radius-md) px-4 py-8 text-center">
            <ImageOff className="size-7 text-(--ink-muted)" aria-hidden="true" />
            <p className="m-0 text-xs font-semibold text-(--ink-secondary)">
              لا توجد صورة إثبات مرفقة (عرض قديم قبل تفعيل شرط الإثبات)
            </p>
          </div>
        ) : (
          <div className="qisma-glass-recessed relative overflow-hidden rounded-(--qisma-radius-md) border border-(--border-subtle)">
            {proofState === "loading" && (
              <div className="flex h-56 animate-pulse items-center justify-center text-xs text-(--ink-muted)">
                جاري تحميل صورة الإثبات...
              </div>
            )}

            {proofState === "error" && (
              <div className="flex h-52 flex-col items-center justify-center gap-2.5 px-4 text-center">
                <AlertCircle
                  className="size-6 text-(--danger-ink)"
                  aria-hidden="true"
                />
                <p className="m-0 text-xs font-semibold text-(--danger-ink)">
                  تعذر تحميل صورة الإثبات من المخزن.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setProofState("loading");
                    setProofReloadKey((k) => k + 1);
                  }}
                  className="qisma-btn-ghost min-h-9 px-3.5 text-xs font-bold"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  <span>إعادة المحاولة</span>
                </button>
              </div>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={proofSrc}
              alt={`إثبات اشتراك ${listing.planName} للمالك ${listing.ownerDisplayName}`}
              onLoad={() => setProofState("ready")}
              onError={() => setProofState("error")}
              onClick={() => proofState === "ready" && setLightboxOpen(true)}
              className={cn(
                "max-h-[340px] w-full cursor-zoom-in object-contain",
                proofState !== "ready" && "hidden"
              )}
            />
          </div>
        )}
      </section>

      {/* Owner & Group Details */}
      <section
        aria-label="بيانات المالك والمجموعة"
        className="qisma-glass-recessed flex flex-col gap-3 rounded-(--qisma-radius-md) p-4 text-xs"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <span className="block text-(--ink-muted)">المقاعد</span>
            <span className="mt-0.5 block font-[family-name:var(--font-num)] text-sm font-bold text-(--ink-primary) tabular-nums">
              {listing.occupiedSeats} / {listing.totalSeats}
            </span>
          </div>
          <div>
            <span className="block text-(--ink-muted)">عائد المقعد</span>
            <span
              dir="ltr"
              className="mt-0.5 block font-[family-name:var(--font-num)] text-sm font-bold text-(--qisma-accent) tabular-nums"
            >
              {formatEgp(listing.ownerPayoutPerSeatEgp)} ج.م
            </span>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <span className="block text-(--ink-muted)">العائد المتوقع</span>
            <span
              dir="ltr"
              className="mt-0.5 block font-[family-name:var(--font-num)] text-sm font-bold text-(--ink-primary) tabular-nums"
            >
              {formatEgp(listing.totalSeats * listing.ownerPayoutPerSeatEgp)} ج.م
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-(--border-subtle) pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-(--ink-muted)">بريد Google:</span>
            <div className="flex items-center gap-1.5">
              <span
                dir="ltr"
                className="font-[family-name:var(--font-num)] font-semibold text-(--ink-primary)"
              >
                {listing.ownerEmail}
              </span>
              <button
                type="button"
                aria-label="نسخ البريد الإلكتروني"
                onClick={() => void handleCopy("email", listing.ownerEmail)}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-secondary) hover:text-(--qisma-accent)"
              >
                {copiedField === "email" ? (
                  <Check className="size-3.5 text-(--qisma-accent)" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-(--ink-muted)">رقم الموبايل:</span>
            <div className="flex items-center gap-1.5">
              <a
                href={buildWhatsappHref(listing.whatsappE164)}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="inline-flex items-center gap-1 font-[family-name:var(--font-num)] font-semibold text-(--qisma-accent) no-underline hover:underline"
              >
                <Phone className="size-3.5" aria-hidden="true" />
                <span>{listing.whatsappE164}</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
              <button
                type="button"
                aria-label="نسخ رقم الموبايل"
                onClick={() => void handleCopy("phone", listing.whatsappE164)}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-secondary) hover:text-(--qisma-accent)"
              >
                {copiedField === "phone" ? (
                  <Check className="size-3.5 text-(--qisma-accent)" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </button>
            </div>
          </div>

          {listing.payoutMethod && listing.payoutAccount && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-(--ink-muted)">بيانات استلام قديمة:</span>
              <span className="font-semibold text-(--ink-secondary)">
                {listing.payoutMethod === "instapay"
                  ? "InstaPay"
                  : "فودافون كاش"}
                :{" "}
                <span dir="ltr" className="font-[family-name:var(--font-num)]">
                  {listing.payoutAccount}
                </span>
              </span>
            </div>
          )}

          {listing.notes && (
            <div className="border-t border-(--border-subtle) pt-2">
              <span className="block text-(--ink-muted)">ملاحظة المالك:</span>
              <p className="mt-0.5 mb-0 font-medium text-(--ink-primary)">
                {listing.notes}
              </p>
            </div>
          )}

          {listing.reviewedAt && (
            <div className="flex items-center justify-between gap-2 border-t border-(--border-subtle) pt-2 text-[0.72rem] text-(--ink-muted)">
              <span>آخر مراجعة:</span>
              <span>{formatDateTimeArabic(listing.reviewedAt)}</span>
            </div>
          )}
        </div>
      </section>

      {/* Previous Rejection Reason Display */}
      {listing.status === "rejected" && listing.rejectionReason && (
        <div className="flex items-start gap-2 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-3.5 py-2.5 text-xs text-(--danger-ink)">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <span className="font-bold">سبب الرفض الحالي: </span>
            <span>{listing.rejectionReason}</span>
          </div>
        </div>
      )}

      {/* Admin Pause Lock Notice */}
      {listing.status === "paused" && listing.pausedByAdmin && (
        <div className="flex items-start gap-2 rounded-(--qisma-radius-sm) border border-(--status-pending-border) bg-(--status-pending-bg) px-3.5 py-2.5 text-xs text-(--status-pending-ink)">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            هذا العرض موقوف مؤقتاً من قِبل الإدارة ومقفل ضد إعادة التفعيل من
            حساب المالك. اضغط «الموافقة وإعادة التفعيل» لفك الإيقاف.
          </span>
        </div>
      )}

      {/* Admin Internal Note */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="listingAdminNote"
          className="text-xs font-bold text-(--ink-primary)"
        >
          ملاحظة داخلية للأدمن (لا تظهر للمالك)
        </label>
        <textarea
          id="listingAdminNote"
          rows={2}
          maxLength={500}
          value={adminNote}
          disabled={busyDecision !== null}
          onChange={(e) => setAdminNote(e.target.value)}
          placeholder="أي تفاصيل عن فحص الفاتورة أو التواصل مع المالك..."
          className="qisma-input min-h-[72px] resize-y px-3.5 py-2.5 text-xs leading-relaxed"
        />
      </div>

      {/* Reject Reason Box */}
      {showRejectBox && (
        <div className="flex flex-col gap-2.5 rounded-(--qisma-radius-md) border border-(--danger-border) bg-(--danger-bg) p-3.5">
          <label
            htmlFor="listingRejectionReason"
            className="text-xs font-bold text-(--danger-ink)"
          >
            سبب الرفض (سيظهر للمالك في حسابه)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {LISTING_REJECTION_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRejectionReason(preset)}
                className="cursor-pointer rounded-full border border-(--danger-border) bg-(--surface-pill-active) px-2.5 py-1 text-[0.7rem] font-semibold text-(--danger-ink) hover:bg-(--danger-bg)"
              >
                {preset}
              </button>
            ))}
          </div>
          <textarea
            id="listingRejectionReason"
            rows={2}
            maxLength={500}
            value={rejectionReason}
            disabled={busyDecision !== null}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="اكتب السبب بوضوح لمساعدة المالك عند إعادة التقديم..."
            className="qisma-input min-h-[68px] resize-y border-(--danger-border) px-3 py-2 text-xs"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyDecision !== null}
              onClick={() => void handleDecision("reject")}
              className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-(--danger-border) bg-(--danger-ink) px-4 text-xs font-bold text-white disabled:opacity-60"
            >
              {busyDecision === "reject" ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <XCircle className="size-4" aria-hidden="true" />
              )}
              <span>تأكيد الرفض</span>
            </button>
            <button
              type="button"
              disabled={busyDecision !== null}
              onClick={() => setShowRejectBox(false)}
              className="qisma-btn-ghost min-h-10 px-4 text-xs font-bold"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-3.5 py-2.5 text-xs font-semibold text-(--danger-ink)"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Primary Review Actions */}
      {!showRejectBox && (
        <div className="flex flex-wrap items-center gap-2.5 border-t border-(--border-subtle) pt-3">
          {(listing.status === "pending_review" ||
            listing.status === "paused" ||
            listing.status === "rejected") && (
            <button
              type="button"
              disabled={busyDecision !== null}
              onClick={() => void handleDecision("approve")}
              className="qisma-btn-primary min-h-11 flex-1 text-sm font-bold disabled:opacity-60"
            >
              {busyDecision === "approve" ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : listing.status === "pending_review" ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <Play className="size-4" aria-hidden="true" />
              )}
              <span>
                {listing.status === "pending_review"
                  ? "الموافقة والنشر"
                  : "الموافقة وإعادة التفعيل"}
              </span>
            </button>
          )}

          {(listing.status === "active" || listing.status === "full") && (
            <button
              type="button"
              disabled={busyDecision !== null}
              onClick={() => void handleDecision("pause")}
              className="qisma-btn-ghost min-h-11 flex-1 text-sm font-bold disabled:opacity-60"
            >
              {busyDecision === "pause" ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Pause className="size-4" aria-hidden="true" />
              )}
              <span>إيقاف مؤقت</span>
            </button>
          )}

          {(listing.status === "pending_review" ||
            (listing.status === "paused" && listing.occupiedSeats === 0)) && (
            <button
              type="button"
              disabled={busyDecision !== null}
              onClick={() => setShowRejectBox(true)}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-(--danger-border) bg-(--danger-bg) px-5 text-sm font-bold text-(--danger-ink) transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <XCircle className="size-4" aria-hidden="true" />
              <span>رفض الطلب</span>
            </button>
          )}
        </div>
      )}

      {/* Lightbox Zoom Dialog */}
      {proofSrc && (
        <DialogPrimitive.Root open={lightboxOpen} onOpenChange={setLightboxOpen}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm" />
            <DialogPrimitive.Popup className="fixed inset-0 z-50 flex items-center justify-center p-4 outline-none">
              <button
                type="button"
                aria-label="إغلاق المعاينة"
                onClick={() => setLightboxOpen(false)}
                className="fixed top-4 end-4 z-10 inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-black/80"
              >
                <X className="size-5" />
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={proofSrc}
                alt={`إثبات اشتراك ${listing.planName}`}
                className="max-h-[90vh] max-w-[95vw] rounded-lg object-contain shadow-2xl"
              />
            </DialogPrimitive.Popup>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      )}
    </div>
  );
}

export function AdminListingReviewSheet({
  listing,
  open,
  onOpenChange,
  onListingUpdated,
}: AdminListingReviewSheetProps) {
  return (
    <ResponsiveGlassSheet
      open={open}
      onOpenChange={onOpenChange}
      title="مراجعة عرض المالك"
      description={
        listing
          ? `فحص صورة إثبات الاشتراك الخاصة بـ ${listing.planName}`
          : undefined
      }
      className="md:w-[min(620px,calc(100vw-48px))]"
    >
      {listing ? (
        <AdminListingReviewContent
          key={`${listing.id}-${listing.status}-${listing.reviewedAt ?? "new"}`}
          listing={listing}
          onListingUpdated={onListingUpdated}
        />
      ) : null}
    </ResponsiveGlassSheet>
  );
}
