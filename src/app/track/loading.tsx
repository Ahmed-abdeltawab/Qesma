import { TrackingNav } from "@/features/tracking/components/tracking-nav";
import { TrackingDetailSkeleton } from "@/features/tracking/components/tracking-skeleton";

export default function TrackLoading() {
  return (
    <>
      <TrackingNav activePage="detail" />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-16">
        <TrackingDetailSkeleton />
      </main>
    </>
  );
}
