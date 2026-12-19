import { ArrowLeft, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { HeroPreviewCard } from "./hero-preview-card";

export function CatalogHero() {
  return (
    <section
      aria-labelledby="heroHeading"
      className="mb-10 grid grid-cols-1 gap-7 pt-2 md:mb-14 md:pt-4 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:items-center lg:gap-10"
    >
      <div className="flex min-w-0 flex-col items-start gap-4 md:items-center md:text-center lg:items-start lg:text-start">
        <div className="qisma-glass-card inline-flex items-center gap-2 rounded-full border-(--mint-border) px-3.5 py-1.5 text-[0.8125rem] font-semibold text-(--mint-ink)">
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full bg-(--accent-bright) shadow-[0_0_0_3px_var(--mint-soft)]"
          />
          <span>دعوة رسمية على إيميلك الشخصي · بدون كلمة مرور</span>
        </div>

        <h1
          id="heroHeading"
          className="m-0 text-[clamp(2.1rem,4.6vw,3.3rem)] leading-[1.14] font-bold tracking-[-0.02em] text-balance text-(--ink-primary)"
        >
          اشتراك كامل.{" "}
          <span className="text-(--qisma-accent)">سعر مقسوم.</span>
        </h1>

        <p className="m-0 max-w-[48ch] text-[clamp(0.975rem,1.45vw,1.1rem)] leading-relaxed font-normal text-(--ink-secondary)">
          احصل على مقعدك الرسمي في أشهر الباقات العائلية بتوفير يصل إلى 73% شهرياً،
          وادفع بسهولة بالجنيه المصري عبر إنستاباي أو فودافون كاش.
        </p>

        <div className="mt-1 flex w-full flex-wrap items-center gap-3 sm:w-auto md:justify-center lg:justify-start">
          <a
            href="#catalog"
            className="qisma-btn-primary min-h-12 flex-1 px-6 text-[0.95rem] font-bold no-underline sm:flex-initial"
          >
            <span>تصفح الباقات والأسعار</span>
            <ArrowLeft className="size-4" strokeWidth={2.2} aria-hidden="true" />
          </a>

          <a
            href="#how-it-works"
            className="qisma-btn-ghost min-h-12 flex-1 px-5 text-[0.9rem] no-underline sm:flex-initial"
          >
            <span>إزاي بتشتغل؟</span>
          </a>
        </div>

        <ul
          aria-label="مميزات قِسمة الأساسية"
          className="m-0 mt-1 flex list-none flex-wrap items-center gap-x-5 gap-y-2 p-0 text-[0.8125rem] font-medium text-(--ink-muted)"
        >
          <li className="inline-flex items-center gap-1.5">
            <Sparkles
              className="size-3.5 shrink-0 text-(--qisma-accent)"
              aria-hidden="true"
            />
            <span>توفير حتى 73% شهرياً</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Zap
              className="size-3.5 shrink-0 text-(--qisma-accent)"
              aria-hidden="true"
            />
            <span>تفعيل خلال 15–30 دقيقة</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <ShieldCheck
              className="size-3.5 shrink-0 text-(--qisma-accent)"
              aria-hidden="true"
            />
            <span>إنستاباي وفودافون كاش</span>
          </li>
        </ul>
      </div>

      <HeroPreviewCard />
    </section>
  );
}
