"use client";

import * as React from "react";
import { Pause, Phone, Play, Users } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toggleOwnerListingStatusAction } from "../actions";
import type { AdminOwnerListingItem } from "../types";

interface AdminListingsPanelProps {
  ownerListings: AdminOwnerListingItem[];
  onListingStatusUpdated: (
    id: string,
    status: AdminOwnerListingItem["status"]
  ) => void;
}

export function AdminListingsPanel({
  ownerListings,
  onListingStatusUpdated,
}: AdminListingsPanelProps) {
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const handleToggleListingStatus = async (listing: AdminOwnerListingItem) => {
    setBusyId(listing.id);
    try {
      const shouldActivate =
        listing.status === "paused" || listing.status === "pending_review";
      const nextStatus = shouldActivate ? "active" : "paused";
      const result = await toggleOwnerListingStatusAction({
        id: listing.id,
        status: nextStatus,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onListingStatusUpdated(result.id, result.status);
      toast.success(
        nextStatus === "active" ? "تم تفعيل العرض" : "تم إيقاف العرض مؤقتاً"
      );
    } finally {
      setBusyId(null);
    }
  };

  if (ownerListings.length === 0) {
    return (
      <section aria-label="عروض المُلاك">
        <div className="qisma-glass-card flex flex-col items-center gap-2 rounded-(--qisma-radius-lg) px-6 py-12 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)">
            <Users className="size-6" aria-hidden="true" />
          </span>
          <h2 className="m-0 text-base font-bold text-(--ink-primary)">
            لا توجد عروض مُلاك بعد
          </h2>
          <p className="m-0 text-sm text-(--ink-muted)">
            ستظهر هنا الباقات المنشورة عبر صفحة «شارك باقتك».
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="عروض المُلاك" className="flex flex-col gap-3">
      <h2 className="m-0 text-sm font-bold text-(--ink-primary)">
        عروض المُلاك ({ownerListings.length})
      </h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {ownerListings.map((listing) => {
          const isPaused = listing.status === "paused";
          const isPendingReview = listing.status === "pending_review";
          const canActivate = isPaused || isPendingReview;
          const isBusy = busyId === listing.id;
          return (
            <article
              key={listing.id}
              className="qisma-glass-card flex flex-col gap-3 rounded-(--qisma-radius-md) p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="m-0 text-sm font-bold text-(--ink-primary)">
                    {listing.ownerDisplayName} ·{" "}
                    <span
                      dir="ltr"
                      className="font-[family-name:var(--font-num)]"
                    >
                      {listing.planName}
                    </span>
                  </h3>
                  <p className="m-0 mt-0.5 text-xs text-(--ink-muted)">
                    {listing.occupiedSeats} / {listing.totalSeats} مقاعد ·{" "}
                    {listing.payoutMethod === "instapay"
                      ? "InstaPay"
                      : "فودافون كاش"}
                    : <span dir="ltr">{listing.payoutAccount}</span>
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-bold",
                    isPaused || isPendingReview
                      ? "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)"
                      : listing.status === "full"
                        ? "border-(--status-info-border) bg-(--status-info-bg) text-(--status-info-ink)"
                        : "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                  )}
                >
                  {isPaused
                    ? "متوقف"
                    : isPendingReview
                      ? "قيد المراجعة"
                      : listing.status === "full"
                        ? "مكتمل"
                        : "نشط"}
                </span>
              </div>

              {listing.notes && (
                <p className="m-0 text-xs text-(--ink-secondary)">
                  {listing.notes}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 border-t border-(--border-subtle) pt-2.5">
                <span
                  dir="ltr"
                  className="inline-flex items-center gap-1.5 font-[family-name:var(--font-num)] text-xs font-semibold text-(--ink-secondary) [unicode-bidi:isolate]"
                >
                  <Phone className="size-3.5" aria-hidden="true" />
                  <span>{listing.whatsappE164}</span>
                </span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleToggleListingStatus(listing)}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-3 text-xs font-semibold text-(--ink-primary) disabled:opacity-50"
                >
                  {canActivate ? (
                    <>
                      <Play className="size-3.5" />
                      <span>تفعيل</span>
                    </>
                  ) : (
                    <>
                      <Pause className="size-3.5" />
                      <span>إيقاف</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
