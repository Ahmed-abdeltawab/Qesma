import { CreditCard, MessageCircle, Smartphone, Zap } from "lucide-react";

const TRUST_ITEMS = [
  {
    label: "دفع محلي عبر InstaPay",
    Icon: CreditCard,
  },
  {
    label: "محفظة فودافون كاش",
    Icon: Smartphone,
  },
  {
    label: "دعوة سريعة لإيميلك",
    Icon: Zap,
  },
  {
    label: "دعم مباشر على واتساب",
    Icon: MessageCircle,
  },
] as const;

export function TrustStrip() {
  return (
    <section
      aria-label="طرق الدفع والضمان"
      className="qisma-glass-card mt-8 grid grid-cols-2 gap-3 rounded-(--qisma-radius-md) p-4 shadow-[var(--glass-card-specular),0_6px_24px_-12px_rgba(15,23,42,0.06)] md:grid-cols-4 md:px-6 md:py-4"
    >
      {TRUST_ITEMS.map(({ label, Icon }) => (
        <div
          key={label}
          className="flex items-center gap-2.5 text-[0.84rem] font-medium text-(--ink-secondary)"
        >
          <span
            aria-hidden="true"
            className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-[10px] border border-(--border-subtle) bg-(--surface-subtle) text-(--qisma-accent)"
          >
            <Icon className="size-[17px]" />
          </span>
          <span>{label}</span>
        </div>
      ))}
    </section>
  );
}
