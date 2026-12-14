import Link from "next/link";
import { ArrowRight, Compass, ShoppingBag } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";

export default function NotFoundPage() {
  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-[75dvh] w-full max-w-[560px] flex-col items-center justify-center px-4 py-12"
    >
      <div className="qisma-glass-featured flex w-full flex-col items-center gap-4 rounded-(--qisma-radius-lg) p-8 text-center md:p-10">
        <BrandLogo size="md" />

        <div className="inline-flex items-center gap-2 rounded-full border border-(--mint-border) bg-(--mint-soft) px-3.5 py-1 text-xs font-bold text-(--mint-ink)">
          <Compass className="size-3.5" aria-hidden="true" />
          <span
            dir="ltr"
            className="font-[family-name:var(--font-num)] tabular-nums"
          >
            404
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="m-0 text-[1.45rem] font-bold text-(--ink-primary)">
            الصفحة غير موجودة
          </h1>
          <p className="m-0 max-w-[38ch] text-sm leading-relaxed text-(--ink-secondary)">
            الرابط الذي تبحث عنه غير متوفر أو تم نقله. يمكنك العودة للرئيسية
            أو تصفح الباقات الرسمية الجاهزة للاشتراك.
          </p>
        </div>

        <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-2.5">
          <Link href="/" className="qisma-btn-primary px-6 no-underline">
            <ArrowRight className="size-4" aria-hidden="true" />
            <span>العودة للرئيسية</span>
          </Link>
          <Link href="/checkout" className="qisma-btn-ghost px-6 no-underline">
            <ShoppingBag className="size-4" aria-hidden="true" />
            <span>تصفح وطلب باقة</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
