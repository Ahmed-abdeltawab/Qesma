import * as React from "react";
import { SiteFooter } from "@/components/shared/site-footer";
import {
  AuthNavFallback,
  AuthNavSlot,
} from "@/features/auth/components/auth-nav-slot";
import { CatalogBrowser } from "@/features/catalog/components/catalog-browser";
import { CatalogHero } from "@/features/catalog/components/catalog-hero";
import { CatalogShell } from "@/features/catalog/components/catalog-shell";
import { TrustStrip } from "@/features/catalog/components/trust-strip";
import { getCatalogSummary } from "@/features/catalog/queries";

export default async function HomePage() {
  const catalog = await getCatalogSummary();

  return (
    <CatalogShell
      hero={<CatalogHero />}
      catalog={<CatalogBrowser catalog={catalog} />}
      trustStrip={<TrustStrip />}
      footer={<SiteFooter />}
      authSlot={
        <React.Suspense fallback={<AuthNavFallback />}>
          <AuthNavSlot />
        </React.Suspense>
      }
    />
  );
}
