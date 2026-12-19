import * as React from "react";
import { OwnerSheetProvider } from "@/components/shared/owner-sheet-context";
import { SiteFooter } from "@/components/shared/site-footer";
import {
  AuthNavFallback,
  AuthNavSlot,
} from "@/features/auth/components/auth-nav-slot";
import { CatalogBrowser } from "@/features/catalog/components/catalog-browser";
import { CatalogHero } from "@/features/catalog/components/catalog-hero";
import { CatalogShell } from "@/features/catalog/components/catalog-shell";
import { FaqSection } from "@/features/catalog/components/faq-section";
import { HowItWorksSection } from "@/features/catalog/components/how-it-works-section";
import { SavingsCalculator } from "@/features/catalog/components/savings-calculator";
import { TrustStrip } from "@/features/catalog/components/trust-strip";
import { getCatalogSummary } from "@/features/catalog/queries";
import { OwnerWaitlistSheet } from "@/features/owner-waitlist/components/owner-waitlist-sheet";

export default async function HomePage() {
  const catalog = await getCatalogSummary();

  return (
    <OwnerSheetProvider>
      <CatalogShell
        hero={<CatalogHero />}
        catalog={<CatalogBrowser catalog={catalog} />}
        savingsCalculator={<SavingsCalculator plans={catalog.plans} />}
        howItWorks={<HowItWorksSection />}
        trustStrip={<TrustStrip />}
        faq={<FaqSection />}
        footer={<SiteFooter />}
        authSlot={
          <React.Suspense fallback={<AuthNavFallback />}>
            <AuthNavSlot />
          </React.Suspense>
        }
      />
      <OwnerWaitlistSheet />
    </OwnerSheetProvider>
  );
}
