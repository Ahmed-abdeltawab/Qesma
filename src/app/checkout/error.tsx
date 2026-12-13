"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { CheckoutNav } from "@/features/orders/components/checkout-nav";

interface CheckoutErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function CheckoutError({ error, reset }: CheckoutErrorProps) {
  React.useEffect(() => {
    console.error("Checkout page error:", error);
  }, [error]);

  return (
    <>
      <CheckoutNav />

      <main className="mx-auto flex min-h-[70dvh] w-full max-w-[560px] flex-col items-center justify-center px-4 py-12">
        <div className="qisma-glass-card flex w-full flex-col items-center gap-4 rounded-(--qisma-radius-lg) p-8 text-center">
          <span
            aria-hidden="true"
            className="inline-flex size-12 items-center justify-center rounded-2xl border border-(--border-subtle) bg-(--surface-subtle) text-destructive"
          >
            <AlertCircle className="size-6" />
          </span>

          <div className="space-y-1.5">
            <h1 className="m-0 text-xl font-bold text-(--ink-primary)">
              حدث خطأ أثناء تحميل صفحة الدفع
            </h1>
            <p className="m-0 text-sm text-(--ink-secondary)">
              تعذر تجهيز بيانات الباقة حالياً. يمكنك المحاولة مرة أخرى أو العودة
              لقائمة الباقات.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={reset}
              className="qisma-btn-primary px-6"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>إعادة المحاولة</span>
            </button>

            <Link href="/" className="qisma-btn-ghost px-5">
              <span>العودة للباقات</span>
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
