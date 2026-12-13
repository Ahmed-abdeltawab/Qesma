import { Skeleton } from "@/components/ui/skeleton";

export function TrackingDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="جاري تحميل بيانات تتبع الطلب"
      className="mx-auto flex w-full max-w-[700px] flex-col gap-4"
    >
      <div className="qisma-glass-card flex flex-col gap-5 rounded-(--qisma-radius-lg) p-5 md:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <Skeleton className="size-[52px] rounded-[16px]" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-40 rounded-lg" />
              <Skeleton className="h-4 w-28 rounded-lg" />
            </div>
          </div>
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>

        <div className="flex items-center justify-between border-y border-(--border-subtle) py-3">
          <Skeleton className="h-9 w-36 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>

        <Skeleton className="h-24 w-full rounded-(--qisma-radius-md)" />
        <Skeleton className="h-20 w-full rounded-(--qisma-radius-md)" />
        <Skeleton className="h-44 w-full rounded-(--qisma-radius-md)" />

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Skeleton className="h-12 w-full rounded-full" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}
