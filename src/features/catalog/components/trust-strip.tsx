import { CreditCard, MessageCircle, ShieldCheck, Zap } from "lucide-react";

const TRUST_ITEMS = [
  {
    title: "دعوة رسمية فقط",
    description: "التفعيل على إيميلك الشخصي بدون طلب كلمة مرور أبداً.",
    Icon: ShieldCheck,
  },
  {
    title: "دفع محلي بالجنيه",
    description: "تحويل مباشر عبر InstaPay أو محفظة فودافون كاش.",
    Icon: CreditCard,
  },
  {
    title: "تفعيل سريع ومضمون",
    description: "مراجعة الإيصال وإرسال الدعوة خلال 15–30 دقيقة.",
    Icon: Zap,
  },
  {
    title: "دعم مباشر على واتساب",
    description: "متابعة فورية لأي استفسار أو تجديد بضغطة زر.",
    Icon: MessageCircle,
  },
] as const;

export function TrustStrip() {
  return (
    <section
      aria-label="طرق الدفع والضمان"
      className="mt-10 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
    >
      {TRUST_ITEMS.map(({ title, description, Icon }) => (
        <div
          key={title}
          className="qisma-glass-card flex items-start gap-3 rounded-(--qisma-radius-md) p-4"
        >
          <span
            aria-hidden="true"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-(--mint-border) bg-(--mint-soft) text-(--qisma-accent)"
          >
            <Icon className="size-[19px]" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h3 className="m-0 text-[0.875rem] font-bold text-(--ink-primary)">
              {title}
            </h3>
            <p className="mt-1 mb-0 text-xs leading-relaxed text-(--ink-muted)">
              {description}
            </p>
          </div>
        </div>
      ))}
    </section>
  );
}
