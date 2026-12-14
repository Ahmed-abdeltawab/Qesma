"use client";

import * as React from "react";
import { Check, Mail, Phone, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface CheckoutStepDetailsProps {
  email: string;
  phone: string;
  emailError?: string;
  phoneError?: string;
  isCompleted?: boolean;
  disabled?: boolean;
  emailInputRef: React.RefObject<HTMLInputElement | null>;
  phoneInputRef: React.RefObject<HTMLInputElement | null>;
  onEmailChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onEmailBlur: () => void;
  onPhoneBlur: () => void;
}

export function CheckoutStepDetails({
  email,
  phone,
  emailError,
  phoneError,
  isCompleted = false,
  disabled = false,
  emailInputRef,
  phoneInputRef,
  onEmailChange,
  onPhoneChange,
  onEmailBlur,
  onPhoneBlur,
}: CheckoutStepDetailsProps) {
  return (
    <section
      id="step1Card"
      aria-labelledby="step1Title"
      className="qisma-glass-card rounded-(--qisma-radius-lg) p-5 md:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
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
            بيانات استلام الدعوة
          </h2>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-full border border-(--track-badge-border) bg-(--track-badge-bg) px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-(--track-badge-ink)">
          بدون تسجيل أو OTP
        </span>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="customerEmail"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              البريد الإلكتروني الشخصي
            </label>
            <span className="text-xs font-medium text-(--ink-muted)">
              مطلوب
            </span>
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
              aria-describedby={emailError ? "emailCallout emailError" : "emailCallout"}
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
              هنبعت الدعوة الرسمية على الإيميل ده — بدون كلمة مرور أبداً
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
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="customerPhone"
              className="text-sm font-semibold text-(--ink-primary)"
            >
              رقم الواتساب المصري
            </label>
            <span className="text-xs font-medium text-(--ink-muted)">
              مطلوب
            </span>
          </div>

          <div className="relative flex items-center">
            <Phone
              className="pointer-events-none absolute start-3.5 size-4 text-(--ink-muted)"
              aria-hidden="true"
            />
            <input
              ref={phoneInputRef}
              id="customerPhone"
              name="phone"
              type="tel"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              spellCheck={false}
              maxLength={32}
              disabled={disabled}
              placeholder="01012345678"
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              onBlur={onPhoneBlur}
              aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? "phoneHelper phoneError" : "phoneHelper"}
              required
              className={cn(
                "qisma-input ps-10 pe-3.5 font-[family-name:var(--font-num)]",
                phoneError &&
                  "border-(--danger-border) bg-(--danger-bg) focus-visible:border-(--danger-ink)"
              )}
            />
          </div>

          <p
            id="phoneHelper"
            className="m-0 text-[0.8rem] text-(--ink-muted)"
          >
            هنبعتلك تأكيد التفعيل ورابط متابعة الطلب على الواتساب.
          </p>

          {phoneError && (
            <p
              id="phoneError"
              role="alert"
              className="m-0 text-[0.8rem] font-semibold text-(--danger-ink)"
            >
              {phoneError}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
