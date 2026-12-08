"use client";

import * as React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  React.useEffect(() => {
    console.error("Catalog page error:", error);
  }, [error]);

  return (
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
            حدث خطأ غير متوقع
          </h1>
          <p className="m-0 text-sm text-(--ink-secondary)">
            تعذر تحميل الباقات حالياً. يرجى المحاولة مرة أخرى بعد لحظات.
          </p>
        </div>

        <button
          type="button"
          onClick={reset}
          className="qisma-btn-primary px-6"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          <span>إعادة المحاولة</span>
        </button>
      </div>
    </main>
  );
}
