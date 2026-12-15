"use client";

import * as React from "react";
import {
  AlertTriangle,
  Check,
  Loader2,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useOptionalOwnerSheet } from "@/components/shared/owner-sheet-context";
import { ResponsiveGlassSheet } from "@/components/shared/responsive-glass-sheet";
import { cn } from "@/lib/utils";
import { submitOwnerWaitlistAction } from "../actions";
import {
  OWNER_NOTES_MAX_LENGTH,
  OWNER_SEATS_MAX,
  OWNER_SEATS_MIN,
  OWNER_SERVICE_NAME_MAX_LENGTH,
  formatArabicSeatsCount,
  normalizeServiceName,
  validateOwnerNotesClient,
  validateOwnerPhoneClient,
  validateOwnerServiceNameClient,
} from "../schemas";
import {
  OWNER_SERVICE_PRESETS,
  type OwnerWaitlistEntryDto,
  type OwnerWaitlistFieldErrors,
} from "../types";

export interface OwnerWaitlistSheetProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const SESSION_STORAGE_KEY = "qisma_session_id";
const DEFAULT_SEATS = 2;
const SEAT_OPTIONS = [1, 2, 3, 4, 5] as const;

interface SubmittedWaitlistState {
  alreadyRegistered: boolean;
  entry: OwnerWaitlistEntryDto;
  message: string;
}

function generateClientUuid(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateSessionId(): string | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY)?.trim();
    if (existing && existing.length >= 4 && existing.length <= 128) {
      return existing;
    }
    const created = `sess_${generateClientUuid()}`;
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return `sess_${generateClientUuid()}`;
  }
}

export function OwnerWaitlistSheet({
  open: openProp,
  onOpenChange: onOpenChangeProp,
}: OwnerWaitlistSheetProps) {
  const sheetContext = useOptionalOwnerSheet();
  const isOpen = openProp ?? sheetContext?.open ?? false;
  const setSheetOpen = onOpenChangeProp ?? sheetContext?.setOpen;

  const [serviceName, setServiceName] = React.useState("");
  const [availableSeats, setAvailableSeats] =
    React.useState<number>(DEFAULT_SEATS);
  const [whatsapp, setWhatsapp] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [website, setWebsite] = React.useState("");

  const [fieldErrors, setFieldErrors] =
    React.useState<OwnerWaitlistFieldErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] =
    React.useState<SubmittedWaitlistState | null>(null);
  const [isPending, setIsPending] = React.useState(false);

  const submittingRef = React.useRef(false);
  const resetAfterCloseTimerRef = React.useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const serviceInputRef = React.useRef<HTMLInputElement | null>(null);
  const whatsappInputRef = React.useRef<HTMLInputElement | null>(null);
  const notesInputRef = React.useRef<HTMLTextAreaElement | null>(null);
  const seatButtonsRef = React.useRef<Array<HTMLButtonElement | null>>([]);
  const prevOpenRef = React.useRef(isOpen);

  const resetFormFields = React.useCallback(() => {
    setServiceName("");
    setAvailableSeats(DEFAULT_SEATS);
    setWhatsapp("");
    setNotes("");
    setWebsite("");
    setFieldErrors({});
    setServerError(null);
    setSubmitted(null);
  }, []);

  React.useEffect(() => {
    return () => {
      if (resetAfterCloseTimerRef.current) {
        clearTimeout(resetAfterCloseTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = isOpen;

    if (!wasOpen && isOpen) {
      if (resetAfterCloseTimerRef.current) {
        clearTimeout(resetAfterCloseTimerRef.current);
        resetAfterCloseTimerRef.current = null;
        resetFormFields();
        return;
      }
      setFieldErrors({});
      setServerError(null);
    } else if (wasOpen && !isOpen && submitted) {
      if (resetAfterCloseTimerRef.current) {
        clearTimeout(resetAfterCloseTimerRef.current);
      }
      resetAfterCloseTimerRef.current = setTimeout(() => {
        resetAfterCloseTimerRef.current = null;
        resetFormFields();
      }, 280);
    }
  }, [isOpen, submitted, resetFormFields]);

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setFieldErrors({});
        setServerError(null);
      }
      setSheetOpen?.(nextOpen);
    },
    [setSheetOpen]
  );

  const handleSelectPreset = (preset: string) => {
    setServiceName(preset);
    setServerError(null);
    setFieldErrors((prev) =>
      prev.serviceName ? { ...prev, serviceName: undefined } : prev
    );
  };

  const handleSeatsChange = (nextSeats: number) => {
    setAvailableSeats(nextSeats);
    setServerError(null);
    setFieldErrors((prev) =>
      prev.availableSeats ? { ...prev, availableSeats: undefined } : prev
    );
  };

  const handleSeatsKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentSeats: number
  ) => {
    let nextSeats: number | null = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      nextSeats =
        currentSeats >= OWNER_SEATS_MAX ? OWNER_SEATS_MIN : currentSeats + 1;
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      nextSeats =
        currentSeats <= OWNER_SEATS_MIN ? OWNER_SEATS_MAX : currentSeats - 1;
    } else if (event.key === "Home") {
      nextSeats = OWNER_SEATS_MIN;
    } else if (event.key === "End") {
      nextSeats = OWNER_SEATS_MAX;
    }

    if (nextSeats !== null) {
      event.preventDefault();
      handleSeatsChange(nextSeats);
      seatButtonsRef.current[nextSeats - 1]?.focus();
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current || isPending) {
      return;
    }

    const serviceError = validateOwnerServiceNameClient(serviceName);
    const whatsappError = validateOwnerPhoneClient(whatsapp);
    const notesError = validateOwnerNotesClient(notes);
    const seatsError =
      availableSeats < OWNER_SEATS_MIN || availableSeats > OWNER_SEATS_MAX
        ? `يرجى اختيار عدد المقاعد بين ${OWNER_SEATS_MIN} و${OWNER_SEATS_MAX}.`
        : undefined;

    if (serviceError || seatsError || whatsappError || notesError) {
      setFieldErrors({
        serviceName: serviceError,
        availableSeats: seatsError,
        whatsapp: whatsappError,
        notes: notesError,
      });
      setServerError(null);

      if (serviceError) {
        serviceInputRef.current?.focus();
      } else if (whatsappError) {
        whatsappInputRef.current?.focus();
      } else if (notesError) {
        notesInputRef.current?.focus();
      }
      return;
    }

    submittingRef.current = true;
    setIsPending(true);
    setFieldErrors({});
    setServerError(null);

    try {
      const result = await submitOwnerWaitlistAction({
        serviceName: normalizeServiceName(serviceName),
        availableSeats,
        whatsapp: whatsapp.trim(),
        notes: notes.trim() || undefined,
        sessionId: getOrCreateSessionId(),
        website: website || undefined,
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setServerError(result.error);
        return;
      }

      setSubmitted({
        alreadyRegistered: result.alreadyRegistered,
        entry: result.entry,
        message: result.message,
      });
      toast.success(result.message);
    } catch {
      setServerError(
        "تعذر إرسال البيانات الآن. تأكد من اتصالك بالإنترنت وحاول مرة أخرى."
      );
    } finally {
      submittingRef.current = false;
      setIsPending(false);
    }
  };

  const normalizedCurrentService =
    normalizeServiceName(serviceName).toLowerCase();

  return (
    <ResponsiveGlassSheet
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={submitted ? "تأكيد تسجيل باقتك" : "شارك باقتك واكسب"}
      description={
        submitted
          ? "بيانات مقاعدك المسجّلة في قائمة انتظار مُلاك قِسمة"
          : "سجّل المقاعد المتاحة في باقتك العائلية وسنتواصل معك فور فتح استقبال المُلاك."
      }
    >
      {submitted ? (
        <div className="flex flex-col items-center gap-4 pt-1 text-center animate-in fade-in-0 duration-200">
          <span
            aria-hidden="true"
            className="inline-flex size-14 items-center justify-center rounded-full border border-(--mint-border) bg-(--mint-soft) text-(--qisma-accent) shadow-[0_0_0_6px_var(--mint-soft)]"
          >
            <Check className="size-7" strokeWidth={2.6} />
          </span>

          <div className="flex flex-col gap-1.5">
            <h3 className="m-0 text-[1.08rem] font-bold text-(--ink-primary)">
              {submitted.alreadyRegistered
                ? "باقتك مسجّلة لدينا بالفعل"
                : "تم تسجيل مقاعدك في قائمة المُلاك بنجاح"}
            </h3>
            <p className="m-0 max-w-[40ch] text-[0.84rem] leading-relaxed text-(--ink-secondary)">
              فريق قِسمة هيتواصل معاك عبر واتساب فور فتح استقبال المُلاك
              الأوائل.
            </p>
          </div>

          <div className="qisma-glass-recessed flex w-full flex-col gap-2.5 rounded-(--qisma-radius-md) p-4 text-start text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-(--ink-muted)">الباقة</span>
              <span
                dir="auto"
                className="text-end font-bold break-words text-(--ink-primary)"
              >
                {submitted.entry.serviceName}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-(--ink-muted)">المقاعد المتاحة</span>
              <span className="inline-flex items-center rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-0.5 text-xs font-bold text-(--mint-ink) tabular-nums">
                {formatArabicSeatsCount(submitted.entry.availableSeats)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-(--ink-muted)">رقم الواتساب</span>
              <span
                dir="ltr"
                className="font-[family-name:var(--font-num)] font-bold text-(--ink-primary) [unicode-bidi:isolate]"
              >
                {submitted.entry.maskedWhatsapp}
              </span>
            </div>

            {submitted.entry.notes && (
              <div className="flex flex-col gap-1 border-t border-(--border-subtle) pt-2.5">
                <span className="text-xs font-medium text-(--ink-muted)">
                  ملاحظاتك
                </span>
                <p
                  dir="auto"
                  className="m-0 text-[0.82rem] leading-relaxed break-words text-(--ink-secondary)"
                >
                  {submitted.entry.notes}
                </p>
              </div>
            )}
          </div>

          <div className="flex w-full flex-col gap-2.5 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="qisma-btn-primary min-h-11 w-full font-bold sm:flex-1"
            >
              <span>إغلاق</span>
            </button>

            <button
              type="button"
              onClick={resetFormFields}
              className="qisma-btn-ghost min-h-11 w-full sm:flex-1"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>تسجيل باقة أخرى</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="flex items-start gap-2.5 rounded-(--qisma-radius-sm) border border-(--mint-border) bg-(--mint-soft) px-3.5 py-2.5 text-[0.82rem] leading-relaxed font-semibold text-(--mint-ink)">
            <ShieldCheck
              className="mt-0.5 size-4 shrink-0 text-(--qisma-accent)"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span>
              بدون مشاركة كلمة المرور — هنكلمك على واتساب فور فتح دفعة المُلاك
            </span>
          </div>

          {/* Service Name + Preset Quick-Select Chips */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ownerService"
                className="text-[0.84rem] font-semibold text-(--ink-primary)"
              >
                اسم الباقة العائلية
              </label>
              <span className="text-xs font-medium text-(--ink-muted)">
                مطلوب
              </span>
            </div>

            <div
              role="group"
              aria-label="اختيارات سريعة للباقات الشائعة"
              className="flex flex-wrap gap-1.5"
            >
              {OWNER_SERVICE_PRESETS.map((preset) => {
                const isSelected =
                  normalizedCurrentService === preset.toLowerCase();
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={isPending}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectPreset(preset)}
                    dir="ltr"
                    className={cn(
                      "inline-flex min-h-11 md:min-h-9 cursor-pointer items-center rounded-full border px-3 font-[family-name:var(--font-num)] text-[0.78rem] font-semibold transition-[background-color,border-color,color] duration-150 ease-(--ease-out) disabled:cursor-not-allowed disabled:opacity-60 [unicode-bidi:isolate]",
                      isSelected
                        ? "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)"
                        : "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-secondary) hover:border-(--border-strong) hover:text-(--ink-primary)"
                    )}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            <input
              ref={serviceInputRef}
              id="ownerService"
              name="serviceName"
              type="text"
              dir="auto"
              maxLength={OWNER_SERVICE_NAME_MAX_LENGTH}
              disabled={isPending}
              placeholder="مثال: YouTube Premium Family…"
              value={serviceName}
              onChange={(e) => {
                setServiceName(e.target.value);
                if (serverError) setServerError(null);
                if (fieldErrors.serviceName) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    serviceName: undefined,
                  }));
                }
              }}
              onBlur={() => {
                const err = validateOwnerServiceNameClient(serviceName);
                if (err) {
                  setFieldErrors((prev) => ({ ...prev, serviceName: err }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.serviceName)}
              aria-describedby={
                fieldErrors.serviceName ? "ownerServiceError" : undefined
              }
              required
              className={cn(
                "qisma-input px-3.5",
                fieldErrors.serviceName &&
                  "border-(--danger-border) bg-(--danger-bg) focus-visible:border-(--danger-ink)"
              )}
            />

            {fieldErrors.serviceName && (
              <p
                id="ownerServiceError"
                role="alert"
                className="m-0 text-[0.78rem] font-semibold text-(--danger-ink)"
              >
                {fieldErrors.serviceName}
              </p>
            )}
          </div>

          {/* Available Seats Segmented Selector (1..5) */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span
                id="ownerSeatsLabel"
                className="text-[0.84rem] font-semibold text-(--ink-primary)"
              >
                عدد المقاعد الفاضية
              </span>
              <span className="text-xs font-semibold text-(--mint-ink)">
                {formatArabicSeatsCount(availableSeats)}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-labelledby="ownerSeatsLabel"
              className="qisma-glass-recessed grid grid-cols-5 gap-1.5 rounded-(--qisma-radius-md) p-1.5"
            >
              {SEAT_OPTIONS.map((seatCount, index) => {
                const isSelected = availableSeats === seatCount;
                return (
                  <button
                    key={seatCount}
                    ref={(el) => {
                      seatButtonsRef.current[index] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    aria-label={formatArabicSeatsCount(seatCount)}
                    disabled={isPending}
                    onClick={() => handleSeatsChange(seatCount)}
                    onKeyDown={(e) => handleSeatsKeyDown(e, seatCount)}
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-(--qisma-radius-sm) border font-[family-name:var(--font-num)] text-[0.95rem] font-bold tabular-nums transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-(--ease-out) active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60",
                      isSelected
                        ? "border-(--mint-border) bg-(--cta-bg) text-(--cta-ink) shadow-[0_4px_12px_-4px_rgba(9,61,56,0.35)]"
                        : "border-transparent bg-transparent text-(--ink-secondary) hover:bg-(--surface-subtle) hover:text-(--ink-primary)"
                    )}
                  >
                    {seatCount}
                  </button>
                );
              })}
            </div>

            {fieldErrors.availableSeats && (
              <p
                role="alert"
                className="m-0 text-[0.78rem] font-semibold text-(--danger-ink)"
              >
                {fieldErrors.availableSeats}
              </p>
            )}
          </div>

          {/* WhatsApp Number */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ownerWhatsapp"
                className="text-[0.84rem] font-semibold text-(--ink-primary)"
              >
                رقم الواتساب
              </label>
              <span className="text-xs font-medium text-(--ink-muted)">
                مطلوب
              </span>
            </div>

            <input
              ref={whatsappInputRef}
              id="ownerWhatsapp"
              name="whatsapp"
              type="tel"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              spellCheck={false}
              maxLength={32}
              disabled={isPending}
              placeholder="010XXXXXXXX"
              value={whatsapp}
              onChange={(e) => {
                setWhatsapp(e.target.value);
                if (serverError) setServerError(null);
                if (fieldErrors.whatsapp) {
                  setFieldErrors((prev) => ({ ...prev, whatsapp: undefined }));
                }
              }}
              onBlur={() => {
                const err = validateOwnerPhoneClient(whatsapp);
                if (err) {
                  setFieldErrors((prev) => ({ ...prev, whatsapp: err }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.whatsapp)}
              aria-describedby={
                fieldErrors.whatsapp
                  ? "ownerWhatsappHint ownerWhatsappError"
                  : "ownerWhatsappHint"
              }
              required
              className={cn(
                "qisma-input px-3.5 font-[family-name:var(--font-num)] [unicode-bidi:isolate]",
                fieldErrors.whatsapp &&
                  "border-(--danger-border) bg-(--danger-bg) focus-visible:border-(--danger-ink)"
              )}
            />

            <p
              id="ownerWhatsappHint"
              className="m-0 text-[0.76rem] text-(--ink-muted)"
            >
              رقم مصري يبدأ بـ 010 أو 011 أو 012 أو 015
            </p>

            {fieldErrors.whatsapp && (
              <p
                id="ownerWhatsappError"
                role="alert"
                className="m-0 text-[0.78rem] font-semibold text-(--danger-ink)"
              >
                {fieldErrors.whatsapp}
              </p>
            )}
          </div>

          {/* Optional Notes */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ownerNotes"
                className="text-[0.84rem] font-semibold text-(--ink-primary)"
              >
                ملاحظات إضافية (اختياري)
              </label>
              <span
                dir="ltr"
                className={cn(
                  "font-[family-name:var(--font-num)] text-[0.75rem] font-medium tabular-nums [unicode-bidi:isolate]",
                  notes.length > OWNER_NOTES_MAX_LENGTH
                    ? "text-(--danger-ink)"
                    : "text-(--ink-muted)"
                )}
              >
                {notes.length} / {OWNER_NOTES_MAX_LENGTH}
              </span>
            </div>

            <textarea
              ref={notesInputRef}
              id="ownerNotes"
              name="notes"
              rows={2}
              dir="auto"
              maxLength={OWNER_NOTES_MAX_LENGTH}
              disabled={isPending}
              placeholder="مثال: الباقة بتتجدد شهرياً أو أي تفاصيل تحب تضيفها..."
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                if (serverError) setServerError(null);
                if (fieldErrors.notes) {
                  setFieldErrors((prev) => ({ ...prev, notes: undefined }));
                }
              }}
              onBlur={() => {
                const err = validateOwnerNotesClient(notes);
                if (err) {
                  setFieldErrors((prev) => ({ ...prev, notes: err }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.notes)}
              aria-describedby={
                fieldErrors.notes ? "ownerNotesError" : undefined
              }
              className={cn(
                "qisma-input min-h-[76px] resize-y px-3.5 py-2.5 leading-relaxed",
                fieldErrors.notes &&
                  "border-(--danger-border) bg-(--danger-bg) focus-visible:border-(--danger-ink)"
              )}
            />

            {fieldErrors.notes && (
              <p
                id="ownerNotesError"
                role="alert"
                className="m-0 text-[0.78rem] font-semibold text-(--danger-ink)"
              >
                {fieldErrors.notes}
              </p>
            )}
          </div>

          {/* Honeypot Field (hidden from real users and assistive tech) */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="ownerWebsite">الموقع الإلكتروني</label>
            <input
              id="ownerWebsite"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-(--qisma-radius-sm) border border-(--danger-border) bg-(--danger-bg) px-3.5 py-2.5 text-[0.82rem] font-semibold text-(--danger-ink)"
            >
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{serverError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="qisma-btn-primary min-h-12 w-full font-bold disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>جاري التسجيل...</span>
              </>
            ) : (
              <span>تسجيل المقاعد</span>
            )}
          </button>
        </form>
      )}
    </ResponsiveGlassSheet>
  );
}
