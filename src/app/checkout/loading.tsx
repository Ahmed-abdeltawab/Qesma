import { SiteFooter } from "@/components/shared/site-footer";
import { CheckoutNav } from "@/features/orders/components/checkout-nav";
import { CheckoutSkeleton } from "@/features/orders/components/checkout-skeleton";

export default function CheckoutLoading() {
  return (
    <>
      <CheckoutNav />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-5 pb-[132px] md:px-6 lg:pt-8 lg:pb-16">
        <CheckoutSkeleton />
        <SiteFooter />
      </main>
    </>
  );
}
