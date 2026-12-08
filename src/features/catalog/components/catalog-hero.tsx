import Image from "next/image";

const STEPS = [
  { num: "1", label: "اختر باقتك" },
  { num: "2", label: "حوّل محلياً" },
  { num: "3", label: "استلم الدعوة على إيميلك" },
] as const;

export function CatalogHero() {
  return (
    <section
      aria-labelledby="heroHeading"
      className="mb-6 grid grid-cols-1 gap-4 md:mb-8 md:gap-5 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)] lg:items-center lg:gap-8"
    >
      <div className="flex min-w-0 flex-col items-start gap-3 md:items-center md:gap-4 md:text-center lg:items-start lg:text-start">
        <div className="qisma-glass-card inline-flex items-center gap-2 rounded-full border-(--mint-border) px-3.5 py-1.5 text-[0.8125rem] font-semibold text-(--mint-ink) shadow-[var(--glass-card-specular),0_4px_14px_-6px_rgba(15,23,42,0.06)]">
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full bg-(--accent-bright) shadow-[0_0_0_3px_var(--mint-soft)]"
          />
          <span>دعوة رسمية على إيميلك · بدون كلمة مرور</span>
        </div>

        <h1
          id="heroHeading"
          className="m-0 text-[clamp(1.875rem,4.2vw,2.85rem)] leading-[1.18] font-bold tracking-[-0.015em] text-(--ink-primary)"
        >
          اشتراك كامل.{" "}
          <span className="text-(--qisma-accent)">سعر مقسوم.</span>
        </h1>

        <p className="m-0 max-w-[54ch] text-[clamp(0.95rem,1.4vw,1.0625rem)] font-normal text-(--ink-secondary)">
          باقات عائلية وأدوات ذكاء اصطناعي بالجنيه المصري عبر إنستاباي وفودافون
          كاش.
        </p>

        <div
          id="how-it-works"
          aria-label="خطوات الاشتراك"
          className="qisma-glass-card mt-1 grid w-full grid-cols-3 gap-2 rounded-(--qisma-radius-md) p-2 shadow-[var(--glass-card-specular),0_6px_22px_-10px_rgba(15,23,42,0.07)] md:inline-flex md:w-auto md:items-center md:rounded-full md:px-2.5 md:py-1.5"
        >
          {STEPS.map((step, index) => (
            <div key={step.num} className="contents">
              <div className="flex flex-col items-center justify-center gap-1 rounded-(--qisma-radius-sm) px-1.5 py-2 text-center text-[0.78rem] font-medium text-(--ink-secondary) md:flex-row md:gap-2 md:rounded-full md:px-3 md:py-1.5 md:text-[0.84rem]">
                <span className="inline-flex size-[22px] shrink-0 items-center justify-center rounded-full border border-(--mint-border) bg-(--mint-soft) font-[family-name:var(--font-num)] text-xs font-bold text-(--mint-ink)">
                  {step.num}
                </span>
                <span>{step.label}</span>
              </div>
              {index < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="hidden text-(--ink-faint) md:inline-flex"
                >
                  ←
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="w-full min-w-0 md:mx-auto md:max-w-[440px] lg:mx-0 lg:max-w-[410px] lg:justify-self-end">
        <div className="qisma-visual-frame h-[158px] max-h-[170px] p-1.5 md:h-[168px] lg:aspect-4/3 lg:h-auto lg:max-h-none">
          <Image
            src="/images/hero-visual.png"
            alt="تصميم زجاجي ثلاثي الأبعاد لبطاقة وحلقة قِسمة"
            width={1200}
            height={900}
            preload
            sizes="(min-width: 1024px) 410px, (min-width: 768px) 440px, 100vw"
            className="h-full w-full rounded-[18px] object-cover object-center transition-[filter] duration-260 ease-(--ease-out)"
          />
        </div>
      </div>
    </section>
  );
}
