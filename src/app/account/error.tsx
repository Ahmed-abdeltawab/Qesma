"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function AccountError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Account route error:", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[540px] items-center justify-center px-4 py-12">
      <div className="qisma-glass-card flex w-full flex-col items-center gap-4 rounded-(--qisma-radius-lg) p-7 text-center">
        <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-(--danger-border) bg-(--danger-bg) text-(--danger-ink)">
          <AlertTriangle className="size-6" aria-hidden="true" />
        </span>

        <h1 className="m-0 text-lg font-bold text-(--ink-primary)">
          تعذر تحميل بيانات الحساب
        </h1>
        <p className="m-0 text-sm text-(--ink-secondary)">
          حدث خطأ غير متوقع أثناء تحميل طلباتك. يمكنك المحاولة مرة أخرى.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="qisma-btn-primary px-5 text-xs font-bold"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>إعادة المحاولة</span>
          </button>

          <Link href="/" className="qisma-btn-ghost px-4 text-xs">
            العودة للباقات
          </Link>
        </div>
      </div>
    </main>
  );
}
