import Link from "next/link";
import { ArrowLeft, Check, MailCheck, ShieldCheck } from "lucide-react";
import { ServiceIcon } from "@/components/shared/service-icon";

export function HeroPreviewCard() {
  return (
    <div className="relative w-full min-w-0">
      {/* Subtle stacked translucent glass back-plate for tactile 3D glass depth */}
      <div
        aria-hidden="true"
        className="qisma-glass-recessed pointer-events-none absolute -inset-x-2 -bottom-2.5 top-4 hidden rounded-[28px] opacity-80 sm:block"
      />

      <div className="qisma-glass-featured relative flex flex-col gap-4 rounded-(--qisma-radius-lg) p-5 md:p-6">
        {/* Card header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-(--ink-secondary)">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full bg-(--accent-bright) shadow-[0_0_0_4px_var(--mint-soft)]"
            />
            <span>معاينة الاشتراك في قِسمة</span>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-1 text-[0.72rem] font-bold text-(--mint-ink)">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
            <span>دعوة رسمية فقط</span>
          </span>
        </div>

        {/* Active sample plan surface */}
        <div className="qisma-glass-recessed flex flex-col gap-3.5 rounded-(--qisma-radius-md) p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <ServiceIcon iconKey="youtube" />
              <div className="min-w-0">
                <p
                  dir="ltr"
                  className="m-0 truncate text-right font-[family-name:var(--font-num)] text-[1.02rem] font-bold text-(--ink-primary) [unicode-bidi:isolate]"
                >
                  YouTube Premium
                </p>
                <p className="mt-0.5 mb-0 text-xs font-medium text-(--ink-muted)">
                  مقعد عائلي خاص
                </p>
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-1 text-[0.72rem] font-bold text-(--mint-ink)">
              وفّر 115 ج.م (64%)
            </span>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-(--border-subtle) pt-3">
            <div className="inline-flex items-baseline gap-1.5">
              <span
                dir="ltr"
                className="font-[family-name:var(--font-num)] text-[2rem] leading-none font-bold text-(--ink-primary) tabular-nums [unicode-bidi:isolate]"
              >
                65
              </span>
              <span className="text-sm font-semibold text-(--ink-secondary)">
                ج.م
              </span>
              <span className="text-xs text-(--ink-muted)">/ شهر</span>
            </div>

            <span className="text-xs font-medium text-(--ink-muted)">
              بدلاً من{" "}
              <span className="font-[family-name:var(--font-num)] line-through tabular-nums">
                180 ج.م
              </span>
            </span>
          </div>

          {/* Visual split indicator bar */}
          <div className="flex flex-col gap-1.5">
            <div className="h-2 w-full overflow-hidden rounded-full bg-(--surface-rail)">
              <div
                className="h-full rounded-full bg-(--accent-bright) transition-[width] duration-300 ease-(--ease-out)"
                style={{ width: "36%" }}
              />
            </div>
            <div className="flex items-center justify-between text-[0.72rem] font-medium text-(--ink-muted)">
              <span>تدفع 36% فقط من السعر</span>
              <Link
                href="/checkout?plan=youtube-premium&tier=monthly"
                className="inline-flex items-center gap-1 font-bold text-(--qisma-accent) hover:underline"
              >
                <span>اطلب الآن</span>
                <ArrowLeft className="size-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* Concierge outcome notification strip */}
        <div className="flex items-center justify-between gap-3 rounded-(--qisma-radius-sm) border border-(--border-subtle) bg-(--surface-subtle) px-3.5 py-2.5 text-xs">
          <div className="flex min-w-0 items-center gap-2 font-medium text-(--ink-secondary)">
            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)">
              <MailCheck className="size-3.5" aria-hidden="true" />
            </span>
            <span className="truncate">
              تم إرسال الدعوة على إيميلك الشخصي · عبر InstaPay
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 font-bold text-(--qisma-accent)">
            <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
            <span>نشط</span>
          </span>
        </div>
      </div>
    </div>
  );
}
