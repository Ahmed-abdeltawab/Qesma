"use client";

import * as React from "react";
import { FloatingNav } from "@/components/shared/floating-nav";
import { MobileDock } from "@/components/shared/mobile-dock";
import { useOwnerSheet } from "@/components/shared/owner-sheet-context";
import { ScrollReveal } from "@/components/shared/scroll-reveal";
import { OwnerBanner } from "./owner-banner";

interface CatalogShellProps {
  hero: React.ReactNode;
  catalog: React.ReactNode;
  savingsCalculator?: React.ReactNode;
  howItWorks?: React.ReactNode;
  trustStrip: React.ReactNode;
  faq?: React.ReactNode;
  footer: React.ReactNode;
  authSlot?: React.ReactNode;
}

export function CatalogShell({
  hero,
  catalog,
  savingsCalculator,
  howItWorks,
  trustStrip,
  faq,
  footer,
  authSlot,
}: CatalogShellProps) {
  const { openSheet } = useOwnerSheet();

  return (
    <div id="top" className="flex min-h-dvh flex-col">
      <FloatingNav
        activeRoute="home"
        onOpenOwner={openSheet}
        authSlot={authSlot}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-16"
      >
        {hero}
        {catalog}
        {savingsCalculator && <ScrollReveal>{savingsCalculator}</ScrollReveal>}
        {howItWorks && <ScrollReveal delayMs={60}>{howItWorks}</ScrollReveal>}
        <ScrollReveal delayMs={60}>{trustStrip}</ScrollReveal>
        {faq && <ScrollReveal delayMs={60}>{faq}</ScrollReveal>}
        <ScrollReveal delayMs={60}>
          <OwnerBanner onOpenOwner={openSheet} />
        </ScrollReveal>
        {footer}
      </main>

      <MobileDock activeRoute="home" onOpenOwner={openSheet} />
    </div>
  );
}
