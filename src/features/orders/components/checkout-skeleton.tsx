import { Skeleton } from "@/components/ui/skeleton";

export function CheckoutSkeleton() {
  return (
    <div>
      <div className="mb-5 flex flex-col items-start gap-2.5">
        <Skeleton className="h-8 w-56 rounded-full" />
        <Skeleton className="h-10 w-72 rounded-xl" />
        <Skeleton className="h-5 w-80 max-w-full rounded-lg" />
      </div>

      <Skeleton className="mb-5 h-14 w-full rounded-(--qisma-radius-md)" />
      <Skeleton className="mb-4 h-16 w-full rounded-(--qisma-radius-md) lg:hidden" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(350px,0.9fr)] lg:items-start lg:gap-6">
        <div className="flex flex-col gap-4 lg:gap-5">
          <Skeleton className="h-[310px] w-full rounded-(--qisma-radius-lg)" />
          <Skeleton className="h-[340px] w-full rounded-(--qisma-radius-lg)" />
          <Skeleton className="h-[240px] w-full rounded-(--qisma-radius-lg)" />
        </div>

        <Skeleton className="hidden h-[440px] w-full rounded-(--qisma-radius-lg) lg:block" />
      </div>
    </div>
  );
}
