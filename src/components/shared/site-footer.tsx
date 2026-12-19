import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { BrandLogo } from "./brand-logo";

export function SiteFooter() {
  const supportWhatsapp = process.env.SUPPORT_WHATSAPP_NUMBER?.replace(
    /\D/g,
    ""
  );
  const whatsappHref = supportWhatsapp
    ? `https://wa.me/${supportWhatsapp}?text=${encodeURIComponent("مرحباً قِسمة، عندي استفسار.")}`
    : null;

  return (
    <footer className="qisma-glass-card mt-10 flex flex-col gap-4 rounded-(--qisma-radius-lg) px-5 py-4 md:mt-14 md:flex-row md:items-center md:justify-between md:px-6">
      <div className="flex flex-wrap items-center gap-4">
        <Link
          href="/"
          aria-label="قِسمة — الرئيسية"
          className="inline-flex shrink-0 items-center rounded-full"
        >
          <BrandLogo size="sm" />
        </Link>
        <span className="text-xs font-medium text-(--ink-muted)">
          © 2026 قِسمة
        </span>
      </div>

      <nav
        aria-label="روابط الفوتر"
        className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold"
      >
        <Link
          href="/plans"
          className="text-(--ink-secondary) transition-colors hover:text-(--qisma-accent)"
        >
          الباقات
        </Link>
        <Link
          href="/share"
          className="text-(--ink-secondary) transition-colors hover:text-(--qisma-accent)"
        >
          شارك باقتك
        </Link>
        <Link
          href="/track"
          className="text-(--ink-secondary) transition-colors hover:text-(--qisma-accent)"
        >
          تتبع طلبي
        </Link>
        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-(--mint-ink) transition-colors hover:text-(--qisma-accent)"
          >
            <MessageCircle className="size-3.5" aria-hidden="true" />
            <span>واتساب</span>
          </a>
        )}
      </nav>

      <div className="flex items-center gap-1.5">
        <span
          dir="ltr"
          className="inline-flex items-center rounded-full border border-(--brand-instapay-border) bg-(--brand-instapay-soft) px-2.5 py-1 font-[family-name:var(--font-num)] text-[0.7rem] font-bold text-(--brand-instapay)"
        >
          InstaPay
        </span>
        <span className="inline-flex items-center rounded-full border border-(--brand-vodafone-border) bg-(--brand-vodafone-soft) px-2.5 py-1 text-[0.7rem] font-bold text-(--brand-vodafone)">
          فودافون كاش
        </span>
      </div>
    </footer>
  );
}
