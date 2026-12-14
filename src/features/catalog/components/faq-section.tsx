"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQ_ITEMS = [
  {
    id: "privacy",
    question: "هل أحتاج لمشاركة كلمة مرور حسابي الشخصي؟",
    answer:
      "نهائياً. جميع اشتراكات قِسمة تعمل بنظام الدعوات الرسمية (Invite-Based) على بريدك الإلكتروني الشخصي، فتحتفظ بحسابك وملفاتك وقوائمك معزولة تماماً وبخصوصية كاملة.",
  },
  {
    id: "activation-time",
    question: "كم يستغرق تفعيل الاشتراك بعد رفع إيصال التحويل؟",
    answer:
      "يراجع فريق قِسمة الإيصال ويرسل لك الدعوة الرسمية على إيميلك خلال 15 إلى 30 دقيقة في أوقات العمل، مع إشعار فوري على الواتساب.",
  },
  {
    id: "payment-methods",
    question: "ما هي طرق الدفع المتاحة في مصر؟",
    answer:
      "يمكنك الدفع بالجنيه المصري عبر عنوان InstaPay أو محفظة فودافون كاش بدون الحاجة لبطاقة دولية، مع رفع لقطة شاشة لإيصال التحويل في خطوة واحدة.",
  },
  {
    id: "ai-rental",
    question: "ما الفرق بين الإيجار المؤقت (3 أو 7 أيام) والاشتراك الشهري للـ AI؟",
    answer:
      "الإيجار المؤقت يمنحك مقعداً رسمياً كاملاً في Claude Team أو ChatGPT Business أو Cursor Teams لمدة محددة (مثلاً لإنجاز مشروع أو Sprint) بسعر أقل وبدون التزام شهري.",
  },
  {
    id: "renewal-support",
    question: "ماذا لو واجهت مشكلة في الدعوة أو أردت التجديد؟",
    answer:
      "يمكنك التواصل مباشرة مع فريق الدعم عبر واتساب من شاشة تأكيد الطلب أو من الفوتر، وسنساعدك فوراً أو نجدد اشتراكك في دقائق.",
  },
] as const;

export function FaqSection() {
  const [openId, setOpenId] = React.useState<string | null>(FAQ_ITEMS[0].id);

  return (
    <section
      id="faq"
      aria-labelledby="faqHeading"
      className="mt-14 scroll-mt-24 md:mt-20"
    >
      <div className="mb-6 flex flex-col gap-1.5">
        <span className="text-xs font-bold tracking-wide text-(--qisma-accent)">
          إجابات واضحة قبل الاشتراك
        </span>
        <h2
          id="faqHeading"
          className="m-0 text-xl font-bold text-(--ink-primary) md:text-2xl"
        >
          الأسئلة الشائعة
        </h2>
      </div>

      <div className="qisma-glass-card divide-y divide-(--border-subtle) overflow-hidden rounded-(--qisma-radius-lg)">
        {FAQ_ITEMS.map((item) => {
          const isOpen = openId === item.id;
          const panelId = `faq-panel-${item.id}`;
          const buttonId = `faq-trigger-${item.id}`;

          return (
            <div key={item.id}>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex min-h-[54px] w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-start transition-colors hover:bg-(--surface-rail)"
              >
                <span className="text-[0.9375rem] font-bold text-(--ink-primary)">
                  {item.question}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "size-4 shrink-0 text-(--ink-muted) transition-transform duration-240 ease-(--ease-out)",
                    isOpen && "rotate-180 text-(--qisma-accent)"
                  )}
                />
              </button>

              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-240 ease-(--ease-out)",
                  isOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                )}
              >
                <div className="overflow-hidden">
                  <p className="m-0 px-5 pb-4 text-[0.875rem] leading-relaxed text-(--ink-secondary)">
                    {item.answer}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
