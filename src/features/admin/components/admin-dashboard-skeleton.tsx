import { Skeleton } from "@/components/ui/skeleton";

export function AdminDashboardSkeleton() {
  return (
    <div className="min-h-dvh">
      <div className="px-3 pt-3 md:px-6 md:pt-4">
        <div className="qisma-glass-nav mx-auto flex min-h-16 max-w-[1160px] items-center justify-between gap-3 rounded-[22px] px-4 py-2 md:rounded-full">
          <Skeleton className="h-8 w-28 rounded-full" />
          <Skeleton className="hidden h-9 w-72 rounded-full md:block" />
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>
      </div>

      <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-5 px-4 pt-6 pb-14 md:px-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-44 rounded-lg" />
          <Skeleton className="h-4 w-72 rounded-lg" />
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-28 w-full rounded-(--qisma-radius-md)"
            />
          ))}
        </div>

        <Skeleton className="h-24 w-full rounded-(--qisma-radius-lg)" />

        <div className="qisma-glass-card flex flex-col gap-3 rounded-(--qisma-radius-lg) p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      </main>
    </div>
  );
}
