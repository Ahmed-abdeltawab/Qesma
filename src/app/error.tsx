"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, RefreshCw } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  React.useEffect(() => {
    console.error("Catalog page error:", error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-[75dvh] w-full max-w-[560px] flex-col items-center justify-center px-4 py-12"
    >
      <div className="qisma-glass-featured flex w-full flex-col items-center gap-4 rounded-(--qisma-radius-lg) p-8 text-center">
        <BrandLogo size="sm" />

        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-2xl border border-(--danger-border) bg-(--danger-bg) text-(--danger-ink)"
        >
          <AlertCircle className="size-6" />
        </span>

        <div className="space-y-1.5">
          <h1 className="m-0 text-xl font-bold text-(--ink-primary)">
            حدث خطأ غير متوقع
          </h1>
          <p className="m-0 text-sm text-(--ink-secondary)">
            تعذر تحميل الباقات حالياً. يرجى المحاولة مرة أخرى بعد لحظات.
          </p>
        </div>

        <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="qisma-btn-primary px-6"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            <span>إعادة المحاولة</span>
          </button>

          <Link href="/" className="qisma-btn-ghost px-5 no-underline">
            <ArrowRight className="size-4" aria-hidden="true" />
            <span>العودة للرئيسية</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
