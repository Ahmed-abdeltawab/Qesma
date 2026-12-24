"use client";

import * as React from "react";
import {
  CheckCircle2,
  Clock,
  Eye,
  ImageOff,
  Phone,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ServiceIcon } from "@/components/shared/service-icon";
import type { OwnerListingStatus } from "@/db/schema";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { AdminListingStatusFilter, AdminOwnerListingItem } from "../types";
import { AdminListingReviewSheet } from "./admin-listing-review-sheet";

const STATUS_BADGE_META: Record<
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

const FILTER_OPTIONS: { id: AdminListingStatusFilter; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "pending_review", label: "قيد المراجعة" },
  { id: "active", label: "نشطة" },
  { id: "full", label: "مكتملة" },
  { id: "paused", label: "متوقفة" },
  { id: "rejected", label: "مرفوضة" },
];

interface AdminListingsPanelProps {
  ownerListings: AdminOwnerListingItem[];
  onListingUpdated: (updated: AdminOwnerListingItem) => void;
}

export function AdminListingsPanel({
  ownerListings,
  onListingUpdated,
}: AdminListingsPanelProps) {
  const [statusFilter, setStatusFilter] =
    React.useState<AdminListingStatusFilter>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedListingId, setSelectedListingId] = React.useState<
    string | null
  >(null);

  const counts = React.useMemo(() => {
    const map: Record<AdminListingStatusFilter, number> = {
      all: ownerListings.length,
      pending_review: 0,
      active: 0,
      full: 0,
      paused: 0,
      rejected: 0,
    };
    for (const item of ownerListings) {
      map[item.status] += 1;
    }
    return map;
  }, [ownerListings]);

  const filteredListings = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ownerListings.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.ownerDisplayName.toLowerCase().includes(q) ||
        item.ownerEmail.toLowerCase().includes(q) ||
        item.whatsappE164.toLowerCase().includes(q) ||
        item.planName.toLowerCase().includes(q)
      );
    });
  }, [ownerListings, statusFilter, searchQuery]);

  const selectedListing = React.useMemo(
    () => ownerListings.find((item) => item.id === selectedListingId) ?? null,
    [ownerListings, selectedListingId]
  );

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
            ستظهر هنا الباقات المرسلة للمراجعة عبر صفحة «شارك باقتك».
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="عروض المُلاك" className="flex flex-col gap-4">
      {/* Filters & Search */}
      <div className="qisma-glass-card flex flex-col gap-3 rounded-(--qisma-radius-md) p-3.5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FILTER_OPTIONS.map((opt) => {
            const isActive = statusFilter === opt.id;
            const count = counts[opt.id];
            const isPendingPill = opt.id === "pending_review" && count > 0;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={cn(
                  "inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-colors",
                  isActive
                    ? isPendingPill
                      ? "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)"
                      : "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                    : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted) hover:text-(--ink-primary)"
                )}
              >
                <span>{opt.label}</span>
                <span
                  dir="ltr"
                  className={cn(
                    "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-[family-name:var(--font-num)] text-[0.68rem] font-bold tabular-nums",
                    isPendingPill && !isActive
                      ? "bg-(--status-pending-bg) text-(--status-pending-ink)"
                      : "bg-(--surface-pill-active) text-current"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative md:w-[260px]">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-(--ink-muted)"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالاسم، الإيميل، الرقم..."
            className="qisma-input min-h-9 w-full rounded-full ps-9 pe-3.5 text-xs"
          />
        </div>
      </div>

      {/* Listing Cards */}
      {filteredListings.length === 0 ? (
        <div className="qisma-glass-card rounded-(--qisma-radius-md) px-6 py-10 text-center text-sm text-(--ink-muted)">
          لا توجد عروض مطابقة للفلتر أو البحث الحالي.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredListings.map((listing) => {
            const statusMeta = STATUS_BADGE_META[listing.status];
            const isPending = listing.status === "pending_review";
            return (
              <article
                key={listing.id}
                onClick={() => setSelectedListingId(listing.id)}
                className={cn(
                  "qisma-glass-card qisma-glass-card-hover flex cursor-pointer flex-col gap-3 rounded-(--qisma-radius-md) p-4 transition-colors",
                  isPending && "border-(--status-pending-border)"
                )}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <ServiceIcon
                      iconKey={listing.planIconKey}
                      className="size-10 rounded-xl"
                    />
                    <div className="min-w-0">
                      <h3 className="m-0 truncate text-sm font-bold text-(--ink-primary)">
                        {listing.ownerDisplayName} ·{" "}
                        <span
                          dir="ltr"
                          className="font-[family-name:var(--font-num)]"
                        >
                          {listing.planName}
                        </span>
                      </h3>
                      <p
                        dir="ltr"
                        className="m-0 mt-0.5 truncate text-right font-[family-name:var(--font-num)] text-[0.72rem] text-(--ink-muted) [unicode-bidi:isolate]"
                      >
                        {listing.ownerEmail}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-bold",
                      statusMeta.className
                    )}
                  >
                    {isPending && (
                      <Clock className="size-3" aria-hidden="true" />
                    )}
                    {listing.status === "active" && (
                      <CheckCircle2 className="size-3" aria-hidden="true" />
                    )}
                    <span>{statusMeta.label}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-2.5 py-0.5 font-[family-name:var(--font-num)] font-semibold text-(--ink-secondary) tabular-nums">
                    {listing.occupiedSeats} / {listing.totalSeats} مقاعد
                  </span>
                  <span
                    dir="ltr"
                    className="inline-flex items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-2.5 py-0.5 font-[family-name:var(--font-num)] font-semibold text-(--qisma-accent) tabular-nums"
                  >
                    {formatEgp(
                      listing.totalSeats * listing.ownerPayoutPerSeatEgp
                    )}{" "}
                    ج.م/شهر
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold",
                      listing.hasProof
                        ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                        : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)"
                    )}
                  >
                    {listing.hasProof ? (
                      <>
                        <ShieldCheck className="size-3" aria-hidden="true" />
                        <span>إثبات مرفق</span>
                      </>
                    ) : (
                      <>
                        <ImageOff className="size-3" aria-hidden="true" />
                        <span>بدون إثبات</span>
                      </>
                    )}
                  </span>
                </div>

                {listing.status === "rejected" && listing.rejectionReason && (
                  <p className="m-0 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-2.5 py-1.5 text-[0.72rem] font-medium text-(--danger-ink)">
                    {listing.rejectionReason}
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
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedListingId(listing.id);
                    }}
                    className={cn(
                      "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-bold",
                      isPending
                        ? "qisma-btn-primary"
                        : "border border-(--border-subtle) bg-(--surface-pill-active) text-(--ink-primary) hover:border-(--border-strong)"
                    )}
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    <span>{isPending ? "مراجعة الإثبات" : "التفاصيل"}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AdminListingReviewSheet
        listing={selectedListing}
        open={Boolean(selectedListing)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setSelectedListingId(null);
        }}
        onListingUpdated={onListingUpdated}
      />
    </section>
  );
}
