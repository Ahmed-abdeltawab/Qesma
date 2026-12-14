import { Skeleton } from "@/components/ui/skeleton";

export function CatalogSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-16">
      <div className="mb-10 flex items-center justify-between rounded-full border border-(--glass-card-border) bg-(--glass-nav-bg) px-4 py-3">
        <Skeleton className="h-8 w-28 rounded-full" />
        <Skeleton className="hidden h-9 w-80 rounded-full md:block" />
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>

      <div className="mb-12 grid grid-cols-1 gap-7 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-10">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-64 rounded-full" />
          <Skeleton className="h-14 w-3/4 rounded-xl" />
          <Skeleton className="h-6 w-5/6 rounded-lg" />
          <div className="flex gap-3">
            <Skeleton className="h-12 w-44 rounded-full" />
            <Skeleton className="h-12 w-32 rounded-full" />
          </div>
        </div>
        <Skeleton className="h-[290px] w-full rounded-(--qisma-radius-lg)" />
      </div>

      <div className="mb-6 flex items-center justify-between">
        <Skeleton className="h-12 w-72 rounded-full" />
        <Skeleton className="hidden h-9 w-64 rounded-full md:block" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton
            key={idx}
            className="h-[260px] w-full rounded-(--qisma-radius-lg)"
          />
        ))}
      </div>
    </div>
  );
}
