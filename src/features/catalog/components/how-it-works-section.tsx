import { CreditCard, MailCheck, MousePointerClick } from "lucide-react";

const HOW_IT_WORKS_STEPS = [
  {
    num: "01",
    title: "اختر الباقة والمدة",
    description:
      "تصفّح الباقات العائلية بتوفير يصل إلى 73%، أو اختر إيجار أدوات الذكاء الاصطناعي لـ 3 أيام أو أسبوع أو شهر كامل.",
    Icon: MousePointerClick,
  },
  {
    num: "02",
    title: "حوّل محلياً وارفع الإيصال",
    description:
      "أدخل بريدك الإلكتروني الشخصي ورقم الواتساب، ثم حوّل المبلغ بالجنيه عبر إنستاباي أو فودافون كاش وارفع لقطة شاشة الإيصال.",
    Icon: CreditCard,
  },
  {
    num: "03",
    title: "استلم الدعوة على إيميلك",
    description:
      "نراجع الإيصال خلال 15–30 دقيقة ونرسل الدعوة الرسمية مباشرة على حسابك الشخصي بدون أي مشاركة لكلمة المرور.",
    Icon: MailCheck,
  },
] as const;

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="howItWorksHeading"
      className="mt-14 scroll-mt-24 md:mt-20"
    >
      <div className="mb-6 flex flex-col gap-1.5 md:mb-8">
        <span className="text-xs font-bold tracking-wide text-(--qisma-accent)">
          آلية التشغيل في قِسمة
        </span>
        <h2
          id="howItWorksHeading"
          className="m-0 text-xl font-bold text-(--ink-primary) md:text-2xl"
        >
          كيف تشترك في 3 خطوات بسيطة؟
        </h2>
        <p className="m-0 text-sm text-(--ink-muted)">
          تجربة سريعة بدون تسجيل معقد أو حاجة لبطاقة دولية.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {HOW_IT_WORKS_STEPS.map(({ num, title, description, Icon }) => (
          <article
            key={num}
            className="qisma-glass-card flex flex-col gap-3.5 rounded-(--qisma-radius-lg) p-5 md:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex size-11 items-center justify-center rounded-2xl border border-(--mint-border) bg-(--mint-soft) text-(--qisma-accent)">
                <Icon className="size-5" strokeWidth={2} aria-hidden="true" />
              </span>
              <span
                dir="ltr"
                className="font-[family-name:var(--font-num)] text-sm font-bold text-(--ink-faint) tabular-nums"
              >
                {num}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <h3 className="m-0 text-base font-bold text-(--ink-primary)">
                {title}
              </h3>
              <p className="m-0 text-[0.84rem] leading-relaxed text-(--ink-secondary)">
                {description}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
