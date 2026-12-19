import type { PlanCategory, PlanTrack, TierKey } from "@/db/schema";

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
  category: PlanCategory;
  maxShareableSeats: number;
  ownerPayoutPerSeatEgp: number;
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
  activeGroupsCount?: number;
  openSeatsCount?: number;
}

export interface CatalogCounts {
  all: number;
  family: number;
  byCategory: Record<PlanCategory, number>;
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
