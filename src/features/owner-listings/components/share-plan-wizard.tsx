"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { ServiceIcon } from "@/components/shared/service-icon";
import type { PaymentMethod, PlanCategory } from "@/db/schema";
import type { AuthUser } from "@/features/auth/types";
import {
  PLAN_CATEGORY_LIST,
  PLAN_CATEGORY_META,
} from "@/features/catalog/categories";
import { CategoryIcon } from "@/features/catalog/components/category-icon";
import type { CatalogPlan } from "@/features/catalog/types";
import { formatEgp } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { createOwnerListingAction } from "../actions";
import {
  LISTING_NOTES_MAX_LENGTH,
  validateListingWhatsappClient,
  validatePayoutAccountClient,
} from "../schemas";
import type { MyOwnerListing, OwnerListingFieldErrors } from "../types";

interface SharePlanWizardProps {
  user: AuthUser;
  plans: CatalogPlan[];
  initialPlanSlug?: string;
}

type WizardStep = 1 | 2 | 3;

function localPhoneFromE164(e164: string | null): string {
  if (!e164) return "";
  if (e164.startsWith("+20")) {
    return `0${e164.slice(3)}`;
  }
  return e164;
}

export function SharePlanWizard({
  user,
  plans,
  initialPlanSlug,
}: SharePlanWizardProps) {
  const matchedInitialPlan = initialPlanSlug
    ? plans.find((p) => p.slug === initialPlanSlug)
    : undefined;

  const [step, setStep] = React.useState<WizardStep>(
    matchedInitialPlan ? 2 : 1
  );
  const [selectedSlug, setSelectedSlug] = React.useState<string | null>(
    matchedInitialPlan?.slug ?? null
  );
  const [categoryFilter, setCategoryFilter] = React.useState<
    PlanCategory | "all"
  >("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const [totalSeats, setTotalSeats] = React.useState<number>(() =>
    matchedInitialPlan
      ? Math.min(2, matchedInitialPlan.maxShareableSeats)
      : 2
  );
  const [payoutMethod, setPayoutMethod] =
    React.useState<PaymentMethod>("instapay");
  const [payoutAccount, setPayoutAccount] = React.useState("");
  const [whatsapp, setWhatsapp] = React.useState(() =>
    localPhoneFromE164(user.whatsappE164)
  );
  const [notes, setNotes] = React.useState("");

  const [fieldErrors, setFieldErrors] =
    React.useState<OwnerListingFieldErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, setIsPending] = React.useState(false);
  const [createdListing, setCreatedListing] =
    React.useState<MyOwnerListing | null>(null);

  const selectedPlan = React.useMemo(
    () => plans.find((p) => p.slug === selectedSlug) ?? null,
    [plans, selectedSlug]
  );

  const filteredPlans = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return plans.filter((plan) => {
      if (categoryFilter !== "all" && plan.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        plan.name.toLowerCase().includes(q) ||
        plan.subtitle.toLowerCase().includes(q) ||
        plan.slug.toLowerCase().includes(q)
      );
    });
  }, [plans, categoryFilter, searchQuery]);

  const seatOptions = React.useMemo(() => {
    const max = selectedPlan?.maxShareableSeats ?? 5;
    return Array.from({ length: max }, (_, idx) => idx + 1);
  }, [selectedPlan]);

  const monthlyEarnings = selectedPlan
    ? totalSeats * selectedPlan.ownerPayoutPerSeatEgp
    : 0;

  const handleSelectPlan = (plan: CatalogPlan) => {
    setSelectedSlug(plan.slug);
    setTotalSeats((prev) =>
      Math.max(1, Math.min(prev, plan.maxShareableSeats))
    );
    setFieldErrors({});
    setServerError(null);
    setStep(2);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedPlan || isPending) return;

    const payoutErr = validatePayoutAccountClient(payoutAccount);
    const phoneErr = validateListingWhatsappClient(whatsapp);

    if (payoutErr || phoneErr) {
      setFieldErrors({
        payoutAccount: payoutErr,
        whatsapp: phoneErr,
      });
      return;
    }

    setFieldErrors({});
    setServerError(null);
    setIsPending(true);

    try {
      const result = await createOwnerListingAction({
        planSlug: selectedPlan.slug,
        totalSeats,
        payoutMethod,
        payoutAccount: payoutAccount.trim(),
        whatsapp: whatsapp.trim(),
        notes: notes.trim() || undefined,
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setServerError(result.error);
        return;
      }

      setCreatedListing(result.listing);
      toast.success("تم نشر باقتك بنجاح");
    } catch {
      setServerError("تعذر نشر الباقة. حاول مرة أخرى.");
    } finally {
      setIsPending(false);
    }
  };

  const resetForAnother = () => {
    setCreatedListing(null);
    setSelectedSlug(null);
    setStep(1);
    setNotes("");
    setFieldErrors({});
    setServerError(null);
  };

  if (createdListing) {
    return (
      <section className="qisma-glass-featured mx-auto flex max-w-[540px] flex-col items-center gap-5 rounded-(--qisma-radius-lg) p-6 text-center md:p-8">
        <span
          aria-hidden="true"
          className="inline-flex size-16 items-center justify-center rounded-full border border-(--mint-border) bg-(--mint-soft) text-(--qisma-accent) shadow-[0_0_0_6px_var(--mint-soft)]"
        >
          <Check className="size-8" strokeWidth={2.6} />
        </span>

        <div>
          <h1 className="m-0 text-xl font-bold text-(--ink-primary)">
            مجموعتك أصبحت متاحة الآن
          </h1>
          <p className="mt-1 mb-0 text-sm text-(--ink-secondary)">
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] font-bold"
            >
              {createdListing.planName}
            </span>{" "}
            · {createdListing.totalSeats}{" "}
            {createdListing.totalSeats === 1 ? "مقعد" : "مقاعد"} متاحة
          </p>
        </div>

        <div className="qisma-glass-recessed flex w-full items-center justify-between rounded-(--qisma-radius-md) px-4 py-3 text-sm">
          <span className="font-medium text-(--ink-muted)">
            العائد الشهري المتوقع
          </span>
          <span
            dir="ltr"
            className="font-[family-name:var(--font-num)] text-lg font-bold text-(--qisma-accent) tabular-nums"
          >
            {formatEgp(
              createdListing.totalSeats * createdListing.ownerPayoutPerSeatEgp
            )}{" "}
            ج.م
          </span>
        </div>

        <div className="flex w-full flex-col gap-2.5 sm:flex-row">
          <Link
            href={`/plans/${encodeURIComponent(createdListing.planSlug)}`}
            className="qisma-btn-primary min-h-11 flex-1 text-sm font-bold no-underline"
          >
            <span>عرض مجموعتي</span>
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/account?tab=owner"
            className="qisma-btn-ghost min-h-11 flex-1 text-sm font-bold no-underline"
          >
            <span>إدارة باقاتي</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={resetForAnother}
          className="cursor-pointer text-xs font-bold text-(--ink-muted) hover:text-(--qisma-accent)"
        >
          مشاركة باقة أخرى
        </button>
      </section>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[780px] flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-[clamp(1.45rem,3vw,2rem)] leading-tight font-bold text-(--ink-primary)">
            شارك باقتك واكسب
          </h1>
          <p className="mt-1 mb-0 text-sm text-(--ink-muted)">
            اعرض مقاعدك الفاضية في 3 خطوات سريعة
          </p>
        </div>
      </div>

      {/* 3-Step Visual Indicator */}
      <nav
        aria-label="خطوات مشاركة الباقة"
        className="qisma-glass-card grid grid-cols-3 gap-1.5 rounded-(--qisma-radius-md) p-1.5"
      >
        {(
          [
            { num: 1, label: "الباقة" },
            { num: 2, label: "المقاعد" },
            { num: 3, label: "الاستلام" },
          ] as const
        ).map((item) => {
          const isCurrent = step === item.num;
          const isDone = step > item.num;
          const canJump =
            item.num === 1 || (selectedPlan !== null && item.num <= step);
          return (
            <button
              key={item.num}
              type="button"
              disabled={!canJump}
              onClick={() => canJump && setStep(item.num)}
              className={cn(
                "flex min-h-10 items-center justify-center gap-1.5 rounded-(--qisma-radius-sm) px-2 text-xs font-bold transition-colors sm:text-sm",
                isCurrent
                  ? "bg-(--cta-bg) text-(--cta-ink)"
                  : isDone
                    ? "cursor-pointer bg-(--mint-soft) text-(--mint-ink)"
                    : "cursor-default text-(--ink-muted)"
              )}
            >
              <span
                className={cn(
                  "inline-flex size-5 shrink-0 items-center justify-center rounded-full font-[family-name:var(--font-num)] text-[0.7rem] font-bold",
                  isCurrent
                    ? "bg-white/20 text-current"
                    : isDone
                      ? "bg-(--cta-bg) text-(--cta-ink)"
                      : "border border-(--border-subtle) bg-(--surface-subtle)"
                )}
              >
                {isDone ? <Check className="size-3" strokeWidth={2.8} /> : item.num}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* STEP 1: Pick Family Plan */}
      {step === 1 && (
        <section
          aria-label="اختر الباقة"
          className="qisma-glass-card flex flex-col gap-4 rounded-(--qisma-radius-lg) p-4 md:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-[320px]">
              <Search
                className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-(--ink-muted)"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن باقتك..."
                className="qisma-input min-h-10 w-full rounded-full ps-10 pe-4 text-sm"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => setCategoryFilter("all")}
                className={cn(
                  "min-h-9 shrink-0 cursor-pointer rounded-full border px-3 text-xs font-bold",
                  categoryFilter === "all"
                    ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                    : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)"
                )}
              >
                الكل
              </button>
              {PLAN_CATEGORY_LIST.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setCategoryFilter(cat.key)}
                  className={cn(
                    "inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-3 text-xs font-bold",
                    categoryFilter === cat.key
                      ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                      : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)"
                  )}
                >
                  <CategoryIcon category={cat.key} className="size-3.5" />
                  <span>{cat.shortLabel}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPlans.map((plan) => {
              const isSelected = selectedSlug === plan.slug;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => handleSelectPlan(plan)}
                  className={cn(
                    "qisma-glass-card-hover flex cursor-pointer flex-col gap-3 rounded-(--qisma-radius-md) border p-4 text-start transition-colors",
                    isSelected
                      ? "border-(--mint-border) bg-(--mint-soft)"
                      : "border-(--border-subtle) bg-(--surface-subtle) hover:border-(--border-strong)"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <ServiceIcon iconKey={plan.iconKey} className="size-10 rounded-xl" />
                    <div className="min-w-0">
                      <p
                        dir="ltr"
                        className="m-0 truncate text-right font-[family-name:var(--font-num)] text-sm font-bold text-(--ink-primary) [unicode-bidi:isolate]"
                      >
                        {plan.name}
                      </p>
                      <p className="m-0 text-[0.72rem] text-(--ink-muted)">
                        {PLAN_CATEGORY_META[plan.category].label}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-(--border-subtle) pt-2.5 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-(--ink-secondary)">
                      <Users className="size-3.5" aria-hidden="true" />
                      <span>حتى {plan.maxShareableSeats} مقاعد</span>
                    </span>
                    <span className="font-[family-name:var(--font-num)] font-bold text-(--qisma-accent) tabular-nums">
                      {formatEgp(plan.ownerPayoutPerSeatEgp)} ج.م/مقعد
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* STEP 2: Choose Allowed Seats + Live Earnings */}
      {step === 2 && selectedPlan && (
        <section
          aria-label="تحديد عدد المقاعد"
          className="qisma-glass-card flex flex-col gap-5 rounded-(--qisma-radius-lg) p-5 md:p-6"
        >
          <div className="flex items-center justify-between gap-3 border-b border-(--border-subtle) pb-4">
            <div className="flex items-center gap-3">
              <ServiceIcon iconKey={selectedPlan.iconKey} />
              <div>
                <h2
                  dir="ltr"
                  className="m-0 text-right font-[family-name:var(--font-num)] text-base font-bold text-(--ink-primary) [unicode-bidi:isolate]"
                >
                  {selectedPlan.name}
                </h2>
                <p className="m-0 text-xs text-(--ink-muted)">
                  الحد المسموح: {selectedPlan.maxShareableSeats} مقاعد
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="qisma-btn-ghost min-h-9 px-3 text-xs"
            >
              تغيير الباقة
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            <label className="text-sm font-bold text-(--ink-primary)">
              كام مقعد فاضي عايز تشاركه؟
            </label>

            <div
              role="radiogroup"
              aria-label="عدد المقاعد المتاحة"
              className={cn(
                "qisma-glass-recessed grid gap-2 rounded-(--qisma-radius-md) p-2",
                seatOptions.length <= 3
                  ? "grid-cols-3"
                  : seatOptions.length === 4
                    ? "grid-cols-4"
                    : "grid-cols-5"
              )}
            >
              {seatOptions.map((count) => {
                const isActive = totalSeats === count;
                return (
                  <button
                    key={count}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => setTotalSeats(count)}
                    className={cn(
                      "flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-(--qisma-radius-sm) border font-[family-name:var(--font-num)] transition-all",
                      isActive
                        ? "border-(--mint-border) bg-(--cta-bg) text-(--cta-ink) shadow-sm"
                        : "border-transparent bg-transparent text-(--ink-secondary) hover:bg-(--surface-subtle)"
                    )}
                  >
                    <span className="text-lg leading-none font-bold tabular-nums">
                      {count}
                    </span>
                    <span className="mt-0.5 text-[0.7rem] font-medium opacity-85">
                      {count === 1 ? "مقعد" : "مقاعد"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Monthly Earnings Pill */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-(--qisma-radius-md) border border-(--mint-border) bg-(--mint-soft) px-4 py-3.5">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-(--mint-ink)">
                العائد الشهري المتوقع
              </span>
              <span className="text-xs text-(--mint-ink)/80">
                {totalSeats} × {formatEgp(selectedPlan.ownerPayoutPerSeatEgp)} ج.م
              </span>
            </div>
            <div className="flex items-baseline gap-1">
              <span
                dir="ltr"
                className="font-[family-name:var(--font-num)] text-[2rem] leading-none font-bold text-(--mint-ink) tabular-nums"
              >
                {formatEgp(monthlyEarnings)}
              </span>
              <span className="text-sm font-bold text-(--mint-ink)">
                ج.م / شهر
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="qisma-btn-ghost min-h-12 px-5"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              <span>السابق</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="qisma-btn-primary min-h-12 flex-1 text-sm font-bold"
            >
              <span>متابعة للاستلام</span>
              <ArrowLeft className="size-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: Payout Info & Publish */}
      {step === 3 && selectedPlan && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="qisma-glass-card flex flex-col gap-4 rounded-(--qisma-radius-lg) p-5 md:p-6"
        >
          <div className="qisma-glass-recessed flex items-center justify-between gap-3 rounded-(--qisma-radius-md) px-4 py-3">
            <div className="flex items-center gap-2.5">
              <ServiceIcon
                iconKey={selectedPlan.iconKey}
                className="size-9 rounded-lg"
              />
              <div>
                <p
                  dir="ltr"
                  className="m-0 text-right font-[family-name:var(--font-num)] text-sm font-bold text-(--ink-primary) [unicode-bidi:isolate]"
                >
                  {selectedPlan.name}
                </p>
                <p className="m-0 text-xs text-(--ink-muted)">
                  {totalSeats} {totalSeats === 1 ? "مقعد" : "مقاعد"}
                </p>
              </div>
            </div>
            <span className="font-[family-name:var(--font-num)] text-sm font-bold text-(--qisma-accent) tabular-nums">
              {formatEgp(monthlyEarnings)} ج.م/شهر
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold text-(--ink-primary)">
              طريقة استلام الأرباح
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPayoutMethod("instapay")}
                className={cn(
                  "min-h-12 cursor-pointer rounded-(--qisma-radius-sm) border font-[family-name:var(--font-num)] text-sm font-bold transition-colors",
                  payoutMethod === "instapay"
                    ? "border-(--brand-instapay-border) bg-(--brand-instapay-soft) text-(--brand-instapay)"
                    : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-secondary)"
                )}
              >
                InstaPay
              </button>
              <button
                type="button"
                onClick={() => setPayoutMethod("vodafone_cash")}
                className={cn(
                  "min-h-12 cursor-pointer rounded-(--qisma-radius-sm) border text-sm font-bold transition-colors",
                  payoutMethod === "vodafone_cash"
                    ? "border-(--brand-vodafone-border) bg-(--brand-vodafone-soft) text-(--brand-vodafone)"
                    : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-secondary)"
                )}
              >
                فودافون كاش
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="sharePayoutAccount"
                className="text-sm font-semibold text-(--ink-primary)"
              >
                {payoutMethod === "instapay"
                  ? "عنوان InstaPay"
                  : "رقم فودافون كاش"}
              </label>
              <input
                id="sharePayoutAccount"
                type="text"
                dir="ltr"
                value={payoutAccount}
                disabled={isPending}
                onChange={(e) => {
                  setPayoutAccount(e.target.value);
                  if (fieldErrors.payoutAccount) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      payoutAccount: undefined,
                    }));
                  }
                }}
                placeholder={
                  payoutMethod === "instapay" ? "name@instapay" : "010XXXXXXXX"
                }
                className={cn(
                  "qisma-input px-3.5 font-[family-name:var(--font-num)]",
                  fieldErrors.payoutAccount && "border-(--danger-border)"
                )}
              />
              {fieldErrors.payoutAccount && (
                <p className="m-0 text-xs font-semibold text-(--danger-ink)">
                  {fieldErrors.payoutAccount}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="shareWhatsapp"
                className="text-sm font-semibold text-(--ink-primary)"
              >
                رقم الواتساب
              </label>
              <input
                id="shareWhatsapp"
                type="tel"
                dir="ltr"
                inputMode="tel"
                value={whatsapp}
                disabled={isPending}
                onChange={(e) => {
                  setWhatsapp(e.target.value);
                  if (fieldErrors.whatsapp) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      whatsapp: undefined,
                    }));
                  }
                }}
                placeholder="010XXXXXXXX"
                className={cn(
                  "qisma-input px-3.5 font-[family-name:var(--font-num)]",
                  fieldErrors.whatsapp && "border-(--danger-border)"
                )}
              />
              {fieldErrors.whatsapp && (
                <p className="m-0 text-xs font-semibold text-(--danger-ink)">
                  {fieldErrors.whatsapp}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="shareNotes"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              ملاحظة قصيرة (اختياري)
            </label>
            <input
              id="shareNotes"
              type="text"
              maxLength={LISTING_NOTES_MAX_LENGTH}
              value={notes}
              disabled={isPending}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: تجديد شهري يوم 1"
              className="qisma-input px-3.5 text-sm"
            />
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-3.5 py-2.5 text-xs font-semibold text-(--danger-ink)"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              disabled={isPending}
              onClick={() => setStep(2)}
              className="qisma-btn-ghost min-h-12 px-5"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              <span>السابق</span>
            </button>

            <button
              type="submit"
              disabled={isPending}
              className="qisma-btn-primary min-h-12 flex-1 text-sm font-bold disabled:opacity-70"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>جاري النشر...</span>
                </>
              ) : (
                <span>نشر الباقة</span>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
