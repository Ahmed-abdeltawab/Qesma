import { Skeleton } from "@/components/ui/skeleton";

export function TrackingLookupSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="جاري تحميل صفحة تتبع الطلب"
      className="mx-auto flex w-full max-w-[680px] flex-col gap-5"
    >
      <div className="qisma-glass-card flex flex-col gap-5 rounded-(--qisma-radius-lg) p-5 md:p-7">
        <div className="space-y-2.5 text-center">
          <Skeleton className="mx-auto h-7 w-40 rounded-full" />
          <Skeleton className="mx-auto h-7 w-64 rounded-lg" />
          <Skeleton className="mx-auto h-4 w-72 rounded-lg" />
        </div>

        <div className="space-y-4">
          <Skeleton className="h-12 w-full rounded-(--qisma-radius-sm)" />
          <Skeleton className="h-12 w-full rounded-(--qisma-radius-sm)" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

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
