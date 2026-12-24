import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ServiceIcon } from "@/components/shared/service-icon";
import type { PublicOwnerListing } from "@/features/owner-listings/types";
import { formatEgp } from "@/lib/formatters";
import { PLAN_CATEGORY_META } from "../categories";
import type { CatalogPlan } from "../types";

interface PlanGroupsViewProps {
  plan: CatalogPlan;
  ownerListings: PublicOwnerListing[];
}

export function PlanGroupsView({ plan, ownerListings }: PlanGroupsViewProps) {
  const activeTier =
    plan.tiers.find((t) => t.tierKey === plan.defaultTierKey) ?? plan.tiers[0];
  const categoryMeta = PLAN_CATEGORY_META[plan.category];

  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/plans"
        className="inline-flex min-h-9 w-fit items-center gap-1.5 text-xs font-bold text-(--ink-muted) no-underline transition-colors hover:text-(--ink-primary)"
      >
        <ArrowRight className="size-3.5" aria-hidden="true" />
        <span>كل الباقات</span>
      </Link>

      {/* Compact Plan Header */}
      <section className="qisma-glass-featured flex flex-col gap-4 rounded-(--qisma-radius-lg) p-5 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="flex items-start gap-3.5">
          <ServiceIcon
            iconKey={plan.iconKey}
            className="size-14 rounded-2xl"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-2.5 py-0.5 text-[0.72rem] font-semibold text-(--ink-secondary)">
                {categoryMeta.label}
              </span>
              {plan.savingsPercent !== null && plan.savingsPercent > 0 && (
                <span className="rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-0.5 font-[family-name:var(--font-num)] text-[0.72rem] font-bold text-(--mint-ink) tabular-nums">
                  وفّر {plan.savingsPercent}%
                </span>
              )}
            </div>

            <h1
              dir="ltr"
              className="mt-1.5 mb-0.5 text-right font-[family-name:var(--font-num)] text-[clamp(1.35rem,3vw,1.9rem)] leading-tight font-bold text-(--ink-primary) [unicode-bidi:isolate]"
            >
              {plan.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-(--ink-muted)">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck
                  className="size-3.5 text-(--qisma-accent)"
                  aria-hidden="true"
                />
                <span>مجموعات مُتحقق منها بضمان قِسمة</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Lock
                  className="size-3.5 text-(--qisma-accent)"
                  aria-hidden="true"
                />
                <span>بدون كلمة مرور</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-(--border-subtle) pt-4 md:flex-col md:items-end md:gap-2 md:border-t-0 md:pt-0">
          <div className="flex items-baseline gap-1.5">
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] text-[2rem] leading-none font-bold text-(--ink-primary) tabular-nums"
            >
              {formatEgp(activeTier.priceEgp)}
            </span>
            <span className="text-sm font-semibold text-(--ink-secondary)">
              ج.م / شهر
            </span>
            {plan.officialMonthlyPriceEgp !== null &&
              plan.officialMonthlyPriceEgp > activeTier.priceEgp && (
                <span className="ms-1 font-[family-name:var(--font-num)] text-xs text-(--ink-faint) line-through tabular-nums">
                  {formatEgp(plan.officialMonthlyPriceEgp)}
                </span>
              )}
          </div>

          <Link
            href={`/share?plan=${encodeURIComponent(plan.slug)}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-(--qisma-accent) no-underline hover:underline"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>عندك الباقة؟ شارك مقاعدك</span>
          </Link>
        </div>
      </section>

      {/* Verified P2P Owner Groups (Spliiit Style) */}
      <section aria-labelledby="groupsHeading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="groupsHeading"
            className="m-0 text-base font-bold text-(--ink-primary) md:text-lg"
          >
            مجموعات المُلاك المتاحة للانضمام
          </h2>
          <span className="text-xs font-semibold text-(--ink-muted)">
            {ownerListings.length}{" "}
            {ownerListings.length === 1 ? "مجموعة متاحة" : "مجموعات متاحة"}
          </span>
        </div>

        {ownerListings.length > 0 ? (
          <div className="flex flex-col gap-3">
            {ownerListings.map((listing) => {
              const initial = listing.ownerFirstName.charAt(0) || "م";
              const seatDots = Array.from(
                { length: listing.totalSeats },
                (_, i) => i < listing.occupiedSeats
              );

              return (
                <article
                  key={listing.id}
                  className="qisma-glass-card qisma-glass-card-hover flex flex-col gap-4 rounded-(--qisma-radius-lg) p-4 sm:flex-row sm:items-center sm:justify-between md:p-5"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-(--mint-border) bg-(--mint-soft) text-base font-bold text-(--mint-ink)"
                    >
                      {initial}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="m-0 text-sm font-bold text-(--ink-primary) md:text-[0.95rem]">
                          مجموعة {listing.ownerFirstName}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-full border border-(--mint-border) bg-(--mint-soft) px-2 py-0.5 text-[0.7rem] font-bold text-(--mint-ink)">
                          <Users className="size-3" aria-hidden="true" />
                          <span>
                            متاح {listing.availableSeats} من{" "}
                            {listing.totalSeats}
                          </span>
                        </span>
                      </div>

                      <div
                        aria-hidden="true"
                        className="mt-1.5 flex items-center gap-1"
                      >
                        {seatDots.map((occupied, idx) => (
                          <span
                            key={idx}
                            className={
                              occupied
                                ? "size-2 rounded-full bg-(--cta-bg)"
                                : "size-2 rounded-full border border-(--mint-border) bg-(--mint-soft)"
                            }
                          />
                        ))}
                      </div>

                      {listing.notes && (
                        <p className="mt-1.5 mb-0 truncate text-xs text-(--ink-muted)">
                          {listing.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-(--border-subtle) pt-3 sm:shrink-0 sm:border-t-0 sm:pt-0">
                    <div className="text-start sm:text-end">
                      <span
                        dir="ltr"
                        className="font-[family-name:var(--font-num)] text-xl font-bold text-(--ink-primary) tabular-nums"
                      >
                        {formatEgp(activeTier.priceEgp)}
                      </span>
                      <span className="ms-1 text-xs font-semibold text-(--ink-muted)">
                        ج.م / شهر
                      </span>
                    </div>

                    <Link
                      href={`/checkout?plan=${encodeURIComponent(plan.slug)}&tier=${encodeURIComponent(activeTier.tierKey)}&listing=${encodeURIComponent(listing.id)}`}
                      className="qisma-btn-primary min-h-11 px-5 text-sm font-bold whitespace-nowrap no-underline"
                    >
                      <span>انضم</span>
                      <ArrowLeft className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="qisma-glass-card flex flex-col items-center gap-4 rounded-(--qisma-radius-lg) px-6 py-10 text-center md:py-12">
            <span
              aria-hidden="true"
              className="inline-flex size-14 items-center justify-center rounded-2xl border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)"
            >
              <Users className="size-7" strokeWidth={1.8} />
            </span>

            <div className="space-y-1.5">
              <h3 className="m-0 text-base font-bold text-(--ink-primary) md:text-lg">
                لا توجد مقاعد متاحة حالياً في هذه الباقة
              </h3>
              <p className="m-0 max-w-[44ch] text-sm leading-relaxed text-(--ink-secondary)">
                جميع مجموعات المُلاك الحالية مكتملة أو قيد المراجعة. عندك باقة{" "}
                <span
                  dir="ltr"
                  className="font-[family-name:var(--font-num)] font-bold text-(--ink-primary)"
                >
                  {plan.name}
                </span>
                ؟ شارك مقاعدك الفاضية واكسب{" "}
                <span className="font-[family-name:var(--font-num)] font-bold text-(--qisma-accent)">
                  {formatEgp(plan.ownerPayoutPerSeatEgp)} ج.م
                </span>{" "}
                عن كل مقعد شهرياً.
              </p>
            </div>

            <div className="flex w-full max-w-[440px] flex-col gap-2.5 sm:flex-row">
              <Link
                href={`/share?plan=${encodeURIComponent(plan.slug)}`}
                className="qisma-btn-primary min-h-11 flex-1 px-5 text-sm font-bold no-underline"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>عندك الباقة دي؟ شاركها واكسب</span>
              </Link>
              <Link
                href="/plans"
                className="qisma-btn-ghost min-h-11 px-5 text-sm font-bold no-underline"
              >
                <span>تصفح باقات أخرى</span>
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
