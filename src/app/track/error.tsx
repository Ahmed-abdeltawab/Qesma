"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { TrackingNav } from "@/features/tracking/components/tracking-nav";

interface TrackErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function TrackError({ error, reset }: TrackErrorProps) {
  React.useEffect(() => {
    console.error("Track page error:", error);
  }, [error]);

  return (
    <>
      <TrackingNav />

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
              حدث خطأ أثناء تحميل صفحة التتبع
            </h1>
            <p className="m-0 text-sm text-(--ink-secondary)">
              تعذر تحميل بيانات الطلب حالياً. يمكنك المحاولة مرة أخرى أو العودة
              لصفحة البحث.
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

            <Link href="/track" className="qisma-btn-ghost px-5">
              <span>صفحة تتبع الطلب</span>
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
