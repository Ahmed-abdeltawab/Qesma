"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Loader2,
  Search,
  ShieldCheck,
  Upload,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { ServiceIcon } from "@/components/shared/service-icon";
import type { PlanCategory } from "@/db/schema";
import type { AuthUser } from "@/features/auth/types";
import {
  PLAN_CATEGORY_LIST,
  PLAN_CATEGORY_META,
} from "@/features/catalog/categories";
import { CategoryIcon } from "@/features/catalog/components/category-icon";
import type { CatalogPlan } from "@/features/catalog/types";
import { formatEgp } from "@/lib/formatters";
import { formatFileSize } from "@/lib/image-file-validation";
import { cn } from "@/lib/utils";
import {
  LISTING_NOTES_MAX_LENGTH,
  validateListingWhatsappClient,
  validateOwnerProofFileClient,
} from "../schemas";
import type {
  CreateOwnerListingResult,
  ExistingOwnerPlanSummary,
  MyOwnerListing,
  OwnerListingFieldErrors,
} from "../types";

interface SharePlanWizardProps {
  user: AuthUser;
  plans: CatalogPlan[];
  initialPlanSlug?: string;
  existingByPlanSlug?: Record<string, ExistingOwnerPlanSummary>;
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
  existingByPlanSlug = {},
}: SharePlanWizardProps) {
  const matchedInitialPlan = initialPlanSlug
    ? plans.find((p) => p.slug === initialPlanSlug)
    : undefined;
  const initialPlanIsBlocked = Boolean(
    matchedInitialPlan && existingByPlanSlug[matchedInitialPlan.slug]
  );

  const [step, setStep] = React.useState<WizardStep>(
    matchedInitialPlan && !initialPlanIsBlocked ? 2 : 1
  );
  const [selectedSlug, setSelectedSlug] = React.useState<string | null>(
    matchedInitialPlan && !initialPlanIsBlocked ? matchedInitialPlan.slug : null
  );
  const [blockedPlanSlug, setBlockedPlanSlug] = React.useState<string | null>(
    matchedInitialPlan && initialPlanIsBlocked ? matchedInitialPlan.slug : null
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
  const [whatsapp, setWhatsapp] = React.useState(() =>
    localPhoneFromE164(user.whatsappE164)
  );
  const [notes, setNotes] = React.useState("");

  const [proofFile, setProofFile] = React.useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = React.useState<string | null>(
    null
  );
  const [isDragOver, setIsDragOver] = React.useState(false);
  const proofInputRef = React.useRef<HTMLInputElement | null>(null);

  const [fieldErrors, setFieldErrors] =
    React.useState<OwnerListingFieldErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [serverErrorCode, setServerErrorCode] = React.useState<string | null>(
    null
  );
  const [isPending, setIsPending] = React.useState(false);
  const [createdListing, setCreatedListing] =
    React.useState<MyOwnerListing | null>(null);

  React.useEffect(() => {
    return () => {
      if (proofPreviewUrl) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  const selectedPlan = React.useMemo(
    () => plans.find((p) => p.slug === selectedSlug) ?? null,
    [plans, selectedSlug]
  );

  const blockedPlan = React.useMemo(
    () => (blockedPlanSlug ? plans.find((p) => p.slug === blockedPlanSlug) ?? null : null),
    [plans, blockedPlanSlug]
  );
  const blockedExisting = blockedPlan
    ? existingByPlanSlug[blockedPlan.slug] ?? null
    : null;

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
    if (existingByPlanSlug[plan.slug]) {
      setBlockedPlanSlug(plan.slug);
      setFieldErrors({});
      setServerError(null);
      setServerErrorCode(null);
      return;
    }
    setBlockedPlanSlug(null);
    setSelectedSlug(plan.slug);
    setTotalSeats((prev) =>
      Math.max(1, Math.min(prev, plan.maxShareableSeats))
    );
    setFieldErrors({});
    setServerError(null);
    setServerErrorCode(null);
    setStep(2);
  };

  const handleSelectProofFile = (file: File | null) => {
    if (!file) return;
    const err = validateOwnerProofFileClient(file);
    if (err) {
      setFieldErrors((prev) => ({ ...prev, proof: err }));
      return;
    }

    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setProofFile(file);
    setProofPreviewUrl(nextUrl);
    setFieldErrors((prev) => ({ ...prev, proof: undefined }));
    setServerError(null);
  };

  const handleRemoveProofFile = () => {
    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl);
    }
    setProofFile(null);
    setProofPreviewUrl(null);
    setFieldErrors((prev) => ({ ...prev, proof: undefined }));
  };

  const handleDragEnterOrOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isPending) {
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
    if (isPending) return;
    const file = event.dataTransfer.files?.[0] ?? null;
    if (file) {
      handleSelectProofFile(file);
    }
  };

  const openProofPicker = () => {
    if (isPending) return;
    proofInputRef.current?.click();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedPlan || isPending) return;

    const proofErr = validateOwnerProofFileClient(proofFile) ?? undefined;
    const phoneErr = validateListingWhatsappClient(whatsapp);

    if (proofErr || phoneErr) {
      setFieldErrors({
        proof: proofErr,
        whatsapp: phoneErr,
      });
      return;
    }

    setFieldErrors({});
    setServerError(null);
    setServerErrorCode(null);
    setIsPending(true);

    try {
      const formData = new FormData();
      formData.append("planSlug", selectedPlan.slug);
      formData.append("totalSeats", String(totalSeats));
      formData.append("whatsapp", whatsapp.trim());
      if (notes.trim()) {
        formData.append("notes", notes.trim());
      }
      if (proofFile) {
        formData.append("proof", proofFile);
      }

      const response = await fetch("/api/owner-listings", {
        method: "POST",
        body: formData,
      });

      const result = (await response.json()) as CreateOwnerListingResult;

      if (!response.ok || !result.ok) {
        if (!result.ok && result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setServerErrorCode(!result.ok && result.code ? result.code : null);
        setServerError(
          !result.ok && result.error
            ? result.error
            : "تعذر إرسال الباقة للمراجعة. حاول مرة أخرى."
        );
        return;
      }

      setCreatedListing(result.listing);
      toast.success("تم استلام باقتك وهي قيد المراجعة الآن");
    } catch {
      setServerError("تعذر إرسال الباقة. تحقق من اتصالك وحاول مرة أخرى.");
    } finally {
      setIsPending(false);
    }
  };

  const resetForAnother = () => {
    handleRemoveProofFile();
    setCreatedListing(null);
    setSelectedSlug(null);
    setBlockedPlanSlug(null);
    setStep(1);
    setNotes("");
    setFieldErrors({});
    setServerError(null);
    setServerErrorCode(null);
  };

  if (createdListing) {
    return (
      <section className="qisma-glass-featured mx-auto flex max-w-[560px] flex-col items-center gap-5 rounded-(--qisma-radius-lg) p-6 text-center md:p-8">
        <span
          aria-hidden="true"
          className="inline-flex size-16 items-center justify-center rounded-full border border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink) shadow-[0_0_0_6px_var(--status-pending-bg)]"
        >
          <Clock className="size-8" strokeWidth={2.3} />
        </span>

        <div>
          <h1 className="m-0 text-xl font-bold text-(--ink-primary)">
            تم استلام باقتك وهي قيد المراجعة
          </h1>
          <p className="mt-1.5 mb-0 text-sm leading-relaxed text-(--ink-secondary)">
            يراجع فريق قِسمة صورة إثبات الاشتراك الخاصة بـ{" "}
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] font-bold"
            >
              {createdListing.planName}
            </span>{" "}
            ({createdListing.totalSeats}{" "}
            {createdListing.totalSeats === 1 ? "مقعد" : "مقاعد"}) قبل إظهارها
            للمشتركين لضمان الأمان والشفافية.
          </p>
        </div>

        <div className="qisma-glass-recessed flex w-full flex-col gap-2.5 rounded-(--qisma-radius-md) px-4 py-3.5 text-sm">
          <div className="flex items-center justify-between gap-2">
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
          <div className="flex items-center justify-between gap-2 border-t border-(--border-subtle) pt-2.5 text-xs">
            <span className="text-(--ink-muted)">حالة الطلب</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-(--status-pending-border) bg-(--status-pending-bg) px-2.5 py-0.5 font-bold text-(--status-pending-ink)">
              <Clock className="size-3" aria-hidden="true" />
              <span>قيد المراجعة</span>
            </span>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2.5 sm:flex-row">
          <Link
            href="/account?tab=owner"
            className="qisma-btn-primary min-h-11 flex-1 text-sm font-bold no-underline"
          >
            <span>متابعة حالة العرض</span>
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/plans"
            className="qisma-btn-ghost min-h-11 flex-1 text-sm font-bold no-underline"
          >
            <span>تصفح الباقات</span>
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
            أضف باقتك العائلية في 3 خطوات — بدون الحاجة لبيانات السحب الآن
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
            { num: 3, label: "الإثبات والتواصل" },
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
                {isDone ? (
                  <Check className="size-3" strokeWidth={2.8} />
                ) : (
                  item.num
                )}
              </span>
              <span className="truncate">{item.label}</span>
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
          {blockedPlan && blockedExisting && (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-(--qisma-radius-md) border border-(--status-pending-border) bg-(--status-pending-bg) px-4 py-3.5 text-sm text-(--status-pending-ink) sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p className="m-0 text-xs leading-relaxed font-semibold md:text-sm">
                  {blockedExisting.status === "pending_review"
                    ? `لديك طلب قيد المراجعة بالفعل لباقة ${blockedPlan.name}. يمكنك متابعة حالة الطلب من حسابك.`
                    : blockedExisting.status === "paused" &&
                        blockedExisting.pausedByAdmin
                      ? `مجموعتك في ${blockedPlan.name} موقوفة مؤقتاً من قِبل الإدارة. يمكنك مراجعة الحالة من حسابك.`
                      : `لديك مجموعة ${blockedPlan.name} مسجلة بالفعل (${blockedExisting.occupiedSeats} / ${blockedExisting.totalSeats} مقاعد). يمكنك تعديل عدد المقاعد (حتى ${blockedPlan.maxShareableSeats} مقاعد) مباشرة من حسابك بدون إنشاء عرض جديد.`}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link
                  href="/account?tab=owner"
                  className="qisma-btn-primary min-h-9 px-3.5 text-xs font-bold no-underline"
                >
                  <span>
                    {blockedExisting.status === "pending_review"
                      ? "متابعة الطلب في حسابي"
                      : blockedExisting.status === "paused" &&
                          blockedExisting.pausedByAdmin
                        ? "الانتقال لحسابي"
                        : "إدارة المقاعد في حسابي"}
                  </span>
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setBlockedPlanSlug(null)}
                  className="qisma-btn-ghost min-h-9 px-3 text-xs font-bold"
                >
                  {blockedExisting.status === "pending_review" ||
                  (blockedExisting.status === "paused" &&
                    blockedExisting.pausedByAdmin)
                    ? "اختيار باقة أخرى"
                    : "مشاركة باقة أخرى"}
                </button>
              </div>
            </div>
          )}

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
              const existing = existingByPlanSlug[plan.slug];
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => handleSelectPlan(plan)}
                  className={cn(
                    "qisma-glass-card-hover flex cursor-pointer flex-col gap-3 rounded-(--qisma-radius-md) border p-4 text-start transition-colors",
                    existing
                      ? "border-(--border-strong) bg-(--surface-subtle) opacity-90"
                      : isSelected
                        ? "border-(--mint-border) bg-(--mint-soft)"
                        : "border-(--border-subtle) bg-(--surface-subtle) hover:border-(--border-strong)"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <ServiceIcon
                        iconKey={plan.iconKey}
                        className="size-10 rounded-xl"
                      />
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
                    {existing && (
                      <span
                        className={cn(
                          "shrink-0 rounded-full border px-2 py-0.5 text-[0.66rem] font-bold",
                          existing.status === "pending_review"
                            ? "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)"
                            : "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                        )}
                      >
                        {existing.status === "pending_review"
                          ? "قيد المراجعة"
                          : "لديك مجموعة"}
                      </span>
                    )}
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

      {/* STEP 2: Choose Allowed Seats + Live Earnings + Optional Notes */}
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
                {totalSeats} × {formatEgp(selectedPlan.ownerPayoutPerSeatEgp)}{" "}
                ج.م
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

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="shareNotes"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              ملاحظة قصيرة للمشتركين (اختياري)
            </label>
            <input
              id="shareNotes"
              type="text"
              maxLength={LISTING_NOTES_MAX_LENGTH}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: تجديد شهري يوم 1 أو حساب مصري"
              className="qisma-input px-3.5 text-sm"
            />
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
              <span>متابعة لإثبات الاشتراك</span>
              <ArrowLeft className="size-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: Subscription Proof Upload & Urgent Contact Phone */}
      {step === 3 && selectedPlan && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="qisma-glass-card flex flex-col gap-5 rounded-(--qisma-radius-lg) p-5 md:p-6"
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
            <span
              dir="ltr"
              className="font-[family-name:var(--font-num)] text-sm font-bold text-(--qisma-accent) tabular-nums"
            >
              {formatEgp(monthlyEarnings)} ج.م/شهر
            </span>
          </div>

          {/* Wallet / Payout Later Reassurance */}
          <div className="flex items-start gap-2.5 rounded-(--qisma-radius-md) border border-(--mint-border) bg-(--mint-soft) px-4 py-3 text-xs leading-relaxed text-(--mint-ink)">
            <Wallet
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p className="m-0 font-medium">
              لا نطلب بيانات السحب الآن. أرباحك تُحفظ تلقائياً في محفظتك داخل
              قِسمة بعد فترة الضمان (30 يوماً)، وتختار طريقة الاستلام (InstaPay
              أو فودافون كاش) فقط عند طلب السحب.
            </p>
          </div>

          {/* Proof Screenshot Upload */}
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="proofInput"
                className="text-sm font-bold text-(--ink-primary)"
              >
                لقطة شاشة إثبات الاشتراك النشط{" "}
                <span className="text-(--danger-ink)">*</span>
              </label>
              <span className="inline-flex items-center gap-1 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-2.5 py-0.5 text-[0.72rem] font-semibold text-(--ink-muted)">
                <ShieldCheck className="size-3.5 text-(--qisma-accent)" />
                <span>خاصة بالإدارة فقط</span>
              </span>
            </div>

            <input
              ref={proofInputRef}
              id="proofInput"
              type="file"
              accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
              disabled={isPending}
              aria-describedby={fieldErrors.proof ? "proofError" : undefined}
              onChange={(event) => {
                if (isPending) return;
                const file = event.target.files?.[0] ?? null;
                if (file) {
                  handleSelectProofFile(file);
                }
                event.target.value = "";
              }}
              className="sr-only"
            />

            {!proofFile || !proofPreviewUrl ? (
              <div
                role="button"
                tabIndex={isPending ? -1 : 0}
                aria-disabled={isPending}
                aria-describedby={fieldErrors.proof ? "proofError" : undefined}
                aria-label="اضغط لاختيار صورة إثبات الاشتراك أو اسحبها هنا"
                onClick={openProofPicker}
                onKeyDown={(event) => {
                  if (isPending) return;
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openProofPicker();
                  }
                }}
                onDragEnter={handleDragEnterOrOver}
                onDragOver={handleDragEnterOrOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "relative flex min-h-[176px] flex-col items-center justify-center gap-2.5 rounded-(--qisma-radius-md) border-[1.5px] border-dashed p-5 text-center transition-[border-color,background-color,box-shadow] duration-180 ease-(--ease-out)",
                  isPending
                    ? "cursor-not-allowed opacity-60"
                    : "cursor-pointer",
                  fieldErrors.proof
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
                  اضغط لرفع صورة إثبات الاشتراك أو اسحبها هنا
                </p>
                <p className="m-0 max-w-[44ch] text-xs leading-relaxed text-(--ink-muted)">
                  صورة لصفحة إدارة الاشتراك أو الفاتورة توضّح اسم الخدمة ونوع
                  الباقة العائلية النشطة. يمكنك إخفاء آخر أرقام البطاقة البنكية.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5 text-[0.72rem] font-semibold text-(--ink-muted)">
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
                  fieldErrors.proof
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
                      src={proofPreviewUrl}
                      alt="معاينة صورة إثبات الاشتراك"
                      width={72}
                      height={92}
                      className="size-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-[3px] text-xs font-bold text-(--mint-ink)">
                      <Check
                        className="size-[13px]"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                      <span>تم إرفاق صورة الإثبات</span>
                    </span>
                    <p
                      dir="ltr"
                      className="m-0 truncate text-right font-[family-name:var(--font-num)] text-sm font-semibold text-(--ink-primary) [unicode-bidi:isolate]"
                    >
                      {proofFile.name}
                    </p>
                    <p className="mt-0.5 mb-0 font-[family-name:var(--font-num)] text-[0.78rem] text-(--ink-muted) tabular-nums">
                      {formatFileSize(proofFile.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={openProofPicker}
                    className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-4 text-[0.8125rem] font-semibold text-(--ink-secondary) transition-colors hover:border-(--border-strong) hover:text-(--ink-primary) disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>تغيير الصورة</span>
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleRemoveProofFile}
                    className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-pill-active) px-4 text-[0.8125rem] font-semibold text-(--ink-secondary) transition-colors hover:border-(--danger-border) hover:text-(--danger-ink) disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            )}

            {fieldErrors.proof && (
              <p
                id="proofError"
                role="alert"
                className="m-0 text-xs font-semibold text-(--danger-ink)"
              >
                {fieldErrors.proof}
              </p>
            )}
          </div>

          {/* Required Egyptian Mobile Number */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="shareWhatsapp"
              className="text-sm font-bold text-(--ink-primary)"
            >
              رقم الموبايل المصري (للتواصل العاجل){" "}
              <span className="text-(--danger-ink)">*</span>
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
            <p className="m-0 text-[0.75rem] text-(--ink-muted)">
              لا يظهر للمشتركين علناً — يُستخدم فقط للتنسيق السريع عند وجود طلب
              دعوة أو نزاع.
            </p>
            {fieldErrors.whatsapp && (
              <p className="m-0 text-xs font-semibold text-(--danger-ink)">
                {fieldErrors.whatsapp}
              </p>
            )}
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex flex-col gap-2.5 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-3.5 py-2.5 text-xs font-semibold text-(--danger-ink) sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{serverError}</span>
              </div>
              {serverErrorCode === "DUPLICATE_PLAN_LISTING" && (
                <Link
                  href="/account?tab=owner"
                  className="inline-flex min-h-8 shrink-0 items-center justify-center gap-1 rounded-full border border-(--danger-border) bg-(--surface-pill-active) px-3 text-xs font-bold text-(--danger-ink) no-underline hover:bg-(--danger-bg)"
                >
                  <span>إدارة باقاتي في حسابي</span>
                  <ArrowLeft className="size-3" aria-hidden="true" />
                </Link>
              )}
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
                  <span>جاري إرسال الطلب...</span>
                </>
              ) : (
                <span>إرسال الباقة للمراجعة</span>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
