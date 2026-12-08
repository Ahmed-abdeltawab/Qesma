import type { PlanTrack, TierKey } from "@/db/schema";

export type CatalogTrackFilter = "all" | PlanTrack;

export interface CatalogTier {
  id: string;
  tierKey: TierKey;
  label: string;
  periodText: string;
  durationDays: number;
  priceEgp: number;
  isDefault: boolean;
  sortOrder: number;
}

export interface CatalogPlan {
  id: string;
  slug: string;
  track: PlanTrack;
  name: string;
  subtitle: string;
  badgeText: string | null;
  displayBadge: string | null;
  iconKey: string;
  officialMonthlyPriceEgp: number | null;
  savingsPercent: number | null;
  guarantees: string[];
  sortOrder: number;
  defaultTierKey: TierKey;
  tiers: CatalogTier[];
}

export interface CatalogCounts {
  all: number;
  family: number;
  ai: number;
}

export interface CatalogSavingsRange {
  min: number;
  max: number;
}

export interface CatalogSummary {
  plans: CatalogPlan[];
  counts: CatalogCounts;
  familySavingsRange: CatalogSavingsRange | null;
}
