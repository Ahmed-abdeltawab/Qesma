import Link from "next/link";
import { MessageCircle, ShieldCheck } from "lucide-react";
import { BrandLogo } from "./brand-logo";

export function SiteFooter() {
  const supportWhatsapp = process.env.SUPPORT_WHATSAPP_NUMBER?.replace(
    /\D/g,
    ""
  );
  const whatsappHref = supportWhatsapp
    ? `https://wa.me/${supportWhatsapp}?text=${encodeURIComponent("مرحباً قِسمة، عندي استفسار عن الباقات.")}`
    : null;

  return (
    <footer className="qisma-glass-card mt-12 rounded-(--qisma-radius-lg) p-6 md:mt-16 md:p-8">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:items-start">
        {/* Brand column */}
        <div className="flex flex-col items-start gap-2.5">
          <Link
            href="/#top"
            aria-label="قِسمة — الصفحة الرئيسية"
            className="inline-flex items-center rounded-full"
          >
            <BrandLogo size="sm" />
          </Link>
          <p className="m-0 text-sm font-bold text-(--ink-primary)">
            اشتراك كامل. سعر مقسوم.
          </p>
          <p className="m-0 max-w-[34ch] text-[0.8125rem] leading-relaxed text-(--ink-muted)">
            باقات عائلية وأدوات ذكاء اصطناعي بالجنيه المصري عبر دعوات رسمية على
            إيميلك الشخصي.
          </p>
        </div>

        {/* Quick links column */}
        <div className="flex flex-col gap-2.5">
          <h2 className="m-0 text-xs font-bold tracking-wide text-(--ink-muted)">
            روابط سريعة
          </h2>
          <nav
            aria-label="روابط الفوتر"
            className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm font-medium"
          >
            <Link
              href="/#catalog"
              className="inline-flex min-h-9 items-center text-(--ink-secondary) transition-colors hover:text-(--qisma-accent)"
            >
              الباقات والأسعار
            </Link>
            <Link
              href="/#how-it-works"
              className="inline-flex min-h-9 items-center text-(--ink-secondary) transition-colors hover:text-(--qisma-accent)"
            >
              إزاي بتشتغل
            </Link>
            <Link
              href="/#faq"
              className="inline-flex min-h-9 items-center text-(--ink-secondary) transition-colors hover:text-(--qisma-accent)"
            >
              الأسئلة الشائعة
            </Link>
            <Link
              href="/account"
              className="inline-flex min-h-9 items-center text-(--ink-secondary) transition-colors hover:text-(--qisma-accent)"
            >
              حسابي واشتراكاتي
            </Link>
          </nav>
        </div>

        {/* Payment & Support column */}
        <div className="flex flex-col items-start gap-3">
          <h2 className="m-0 text-xs font-bold tracking-wide text-(--ink-muted)">
            الدفع المحلي والدعم
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <span
              dir="ltr"
              className="inline-flex items-center gap-1.5 rounded-full border border-(--brand-instapay-border) bg-(--brand-instapay-soft) px-3 py-1.5 font-[family-name:var(--font-num)] text-xs font-bold text-(--brand-instapay)"
            >
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-current"
              />
              <span>InstaPay</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-(--brand-vodafone-border) bg-(--brand-vodafone-soft) px-3 py-1.5 text-xs font-bold text-(--brand-vodafone)">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-current"
              />
              <span>فودافون كاش</span>
            </span>
          </div>

          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-(--mint-border) bg-(--mint-soft) px-4 text-xs font-bold text-(--mint-ink) transition-colors hover:border-(--qisma-accent)"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              <span>دعم مباشر عبر واتساب</span>
            </a>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2 border-t border-(--border-subtle) pt-4 text-xs text-(--ink-muted) sm:flex-row sm:items-center sm:justify-between">
        <span className="font-medium">© 2026 قِسمة — جميع الحقوق محفوظة</span>
        <span className="inline-flex items-center gap-1.5 font-medium text-(--ink-secondary)">
          <ShieldCheck
            className="size-3.5 shrink-0 text-(--qisma-accent)"
            aria-hidden="true"
          />
          <span>تفعيل عبر الدعوات الرسمية فقط · بدون كلمة مرور</span>
        </span>
      </div>
    </footer>
  );
}
