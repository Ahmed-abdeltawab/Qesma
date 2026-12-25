"use client";

import * as React from "react";
import { AlertTriangle, Check, Mail, RotateCcw, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { getServiceRestrictionsForPlan } from "../service-restrictions";

interface CheckoutStepDetailsProps {
  planSlug: string;
  accountEmail: string;
  email: string;
  emailError?: string;
  restrictionsAccepted: boolean;
  restrictionsError?: string;
  isCompleted?: boolean;
  disabled?: boolean;
  emailInputRef: React.RefObject<HTMLInputElement | null>;
  restrictionsCheckboxRef: React.RefObject<HTMLInputElement | null>;
  onEmailChange: (value: string) => void;
  onEmailBlur: () => void;
  onRestrictionsAcceptedChange: (accepted: boolean) => void;
}

export function CheckoutStepDetails({
  planSlug,
  accountEmail,
  email,
  emailError,
  restrictionsAccepted,
  restrictionsError,
  isCompleted = false,
  disabled = false,
  emailInputRef,
  restrictionsCheckboxRef,
  onEmailChange,
  onEmailBlur,
  onRestrictionsAcceptedChange,
}: CheckoutStepDetailsProps) {
  const isCustomInviteEmail =
    email.trim().toLowerCase() !== accountEmail.trim().toLowerCase();
  const restrictions = getServiceRestrictionsForPlan(planSlug);

  return (
    <section
      id="step1Card"
      aria-labelledby="step1Title"
      className="qisma-glass-card rounded-(--qisma-radius-lg) p-5 md:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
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
            {isCompleted ? <Check className="size-4" strokeWidth={2.5} /> : "1"}
          </span>
          <h2
            id="step1Title"
            className="m-0 text-[1.0625rem] font-bold text-(--ink-primary)"
          >
            إيميل استلام الدعوة
          </h2>
        </div>

        <span className="inline-flex max-w-full shrink-0 items-center gap-1 rounded-full border border-(--track-badge-border) bg-(--track-badge-bg) px-2.5 py-1 text-xs font-semibold text-(--track-badge-ink)">
          <span>حسابك:</span>
          <span
            dir="ltr"
            className="max-w-[180px] truncate font-[family-name:var(--font-num)] [unicode-bidi:isolate]"
          >
            {accountEmail}
          </span>
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="customerEmail"
            className="text-sm font-semibold text-(--ink-primary)"
          >
            إيميل استلام الدعوة
          </label>
          {isCustomInviteEmail ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onEmailChange(accountEmail)}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-(--qisma-accent) transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>إعادة تعيين لإيميل Google</span>
            </button>
          ) : (
            <span className="text-xs font-medium text-(--ink-muted)">
              مطلوب
            </span>
          )}
        </div>

        <div className="relative flex items-center">
          <Mail
            className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
            aria-hidden="true"
          />
          <input
            ref={emailInputRef}
            id="customerEmail"
            name="email"
            type="email"
            dir="ltr"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            maxLength={254}
            disabled={disabled}
            placeholder="name@example.com"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            onBlur={onEmailBlur}
            aria-invalid={Boolean(emailError)}
            aria-describedby={
              emailError ? "emailCallout emailError" : "emailCallout"
            }
            required
            className={cn(
              "qisma-input ps-10 pe-3.5",
              emailError &&
                "border-(--danger-border) bg-(--danger-bg) focus-visible:border-(--danger-ink)"
            )}
          />
        </div>

        <div
          id="emailCallout"
          className="flex items-start gap-2.5 rounded-(--qisma-radius-sm) border border-(--mint-border) bg-(--mint-soft) px-3.5 py-3 text-[0.84rem] leading-normal font-semibold text-(--mint-ink)"
        >
          <ShieldCheck
            className="mt-0.5 size-[17px] shrink-0 text-(--qisma-accent)"
            strokeWidth={2.2}
            aria-hidden="true"
          />
          <span>
            مملوء تلقائياً بإيميل حسابك على Google — يمكنك تعديله إذا أردت استلام
            الدعوة على إيميل آخر (مثل{" "}
            <span dir="ltr" className="font-[family-name:var(--font-num)]">
              @icloud.com
            </span>{" "}
            لـ Apple One أو{" "}
            <span dir="ltr" className="font-[family-name:var(--font-num)]">
              @outlook.com
            </span>{" "}
            لـ Microsoft 365).
          </span>
        </div>

        {emailError && (
          <p
            id="emailError"
            role="alert"
            className="m-0 text-[0.8rem] font-semibold text-(--danger-ink)"
          >
            {emailError}
          </p>
        )}

        {restrictions && (
          <div
            className={cn(
              "mt-2 flex flex-col gap-2.5 rounded-(--qisma-radius-sm) border border-(--status-pending-border) bg-(--status-pending-bg) p-3.5 text-[0.82rem] leading-relaxed text-(--status-pending-ink)",
              restrictionsError && "border-(--danger-border)"
            )}
          >
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="m-0 font-bold text-(--ink-primary)">
                  {restrictions.title}
                </p>
                <ul className="m-0 flex list-disc flex-col gap-1 ps-4 text-(--ink-secondary)">
                  {restrictions.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </div>
            </div>

            {restrictions.requireAcknowledgement && (
              <div className="border-t border-(--status-pending-border) pt-2.5">
                <label className="flex min-h-11 cursor-pointer items-start gap-2.5 rounded-lg px-1 py-1 text-xs font-bold text-(--ink-primary) transition-colors hover:bg-black/5">
                  <input
                    ref={restrictionsCheckboxRef}
                    id="restrictionsAccepted"
                    name="restrictionsAccepted"
                    type="checkbox"
                    checked={restrictionsAccepted}
                    disabled={disabled}
                    aria-invalid={Boolean(restrictionsError)}
                    aria-describedby={
                      restrictionsError ? "restrictionsError" : undefined
                    }
                    onChange={(e) =>
                      onRestrictionsAcceptedChange(e.target.checked)
                    }
                    className="mt-0.5 size-4 shrink-0 cursor-pointer accent-(--qisma-accent)"
                  />
                  <span>
                    {restrictions.acknowledgementLabel ??
                      "أقرّ بأن حسابي يستوفي هذه الشروط وجاهز لاستقبال الدعوة"}
                  </span>
                </label>

                {restrictionsError && (
                  <p
                    id="restrictionsError"
                    role="alert"
                    className="mt-1 mb-0 ps-7 text-[0.78rem] font-semibold text-(--danger-ink)"
                  >
                    {restrictionsError}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
