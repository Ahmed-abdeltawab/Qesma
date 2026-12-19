import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db";
import {
  planTiers,
  plans,
  type PlanCategory,
  type PlanTrack,
  type TierKey,
} from "@/db/schema";
import { computeSavingsPercent } from "@/lib/formatters";
import { planSlugSchema, tierKeySchema } from "./schemas";
import type {
  CatalogPlan,
  CatalogSavingsRange,
  CatalogSummary,
  CatalogTier,
} from "./types";

export const CATALOG_CACHE_TAG = "catalog";

interface RawPlanTierRow {
  id: string;
  tierKey: TierKey;
  label: string;
  periodText: string;
  durationDays: number;
  priceEgp: number;
  isDefault: boolean;
  sortOrder: number;
}

interface RawPlanRow {
  id: string;
  slug: string;
  track: PlanTrack;
  category: PlanCategory;
  maxShareableSeats: number;
  ownerPayoutPerSeatEgp: number;
  name: string;
  subtitle: string;
  badgeText: string | null;
  iconKey: string;
  officialMonthlyPriceEgp: number | null;
  guarantees: string[];
  sortOrder: number;
  tiers: RawPlanTierRow[];
}

function mapPlanRowToCatalogPlan(row: RawPlanRow): CatalogPlan | null {
  if (!row.tiers || row.tiers.length === 0) {
    return null;
  }

  const tiers: CatalogTier[] = row.tiers.map((tier) => ({
    id: tier.id,
    tierKey: tier.tierKey,
    label: tier.label,
    periodText: tier.periodText,
    durationDays: tier.durationDays,
    priceEgp: tier.priceEgp,
    isDefault: tier.isDefault,
    sortOrder: tier.sortOrder,
  }));

  const defaultTier = tiers.find((tier) => tier.isDefault) ?? tiers[0];
  const monthlyTier =
    tiers.find((tier) => tier.tierKey === "monthly") ?? defaultTier;

  const savingsPercent = computeSavingsPercent(
    row.officialMonthlyPriceEgp,
    monthlyTier.priceEgp
  );

  const displayBadge =
    savingsPercent !== null ? `وفّر ${savingsPercent}%` : row.badgeText;

  return {
    id: row.id,
    slug: row.slug,
    track: row.track,
    category: row.category,
    maxShareableSeats: row.maxShareableSeats,
    ownerPayoutPerSeatEgp: row.ownerPayoutPerSeatEgp,
    name: row.name,
    subtitle: row.subtitle,
    badgeText: row.badgeText,
    displayBadge,
    iconKey: row.iconKey,
    officialMonthlyPriceEgp: row.officialMonthlyPriceEgp,
    savingsPercent,
    guarantees: Array.isArray(row.guarantees) ? row.guarantees : [],
    sortOrder: row.sortOrder,
    defaultTierKey: defaultTier.tierKey,
    tiers,
  };
}

const PLAN_PUBLIC_COLUMNS = {
  id: true,
  slug: true,
  track: true,
  category: true,
  maxShareableSeats: true,
  ownerPayoutPerSeatEgp: true,
  name: true,
  subtitle: true,
  badgeText: true,
  iconKey: true,
  officialMonthlyPriceEgp: true,
  guarantees: true,
  sortOrder: true,
} as const;

const TIER_PUBLIC_COLUMNS = {
  id: true,
  tierKey: true,
  label: true,
  periodText: true,
  durationDays: true,
  priceEgp: true,
  isDefault: true,
  sortOrder: true,
} as const;

export async function getCatalogPlans(
  track?: PlanTrack
): Promise<CatalogPlan[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG);

  const db = getDb();
  const whereClause = track
    ? and(eq(plans.isActive, true), eq(plans.track, track))
    : eq(plans.isActive, true);

  const rows = await db.query.plans.findMany({
    where: whereClause,
    orderBy: [asc(plans.sortOrder)],
    columns: PLAN_PUBLIC_COLUMNS,
    with: {
      tiers: {
        where: eq(planTiers.isActive, true),
        orderBy: [asc(planTiers.sortOrder)],
        columns: TIER_PUBLIC_COLUMNS,
      },
    },
  });

  return rows
    .map(mapPlanRowToCatalogPlan)
    .filter((plan): plan is CatalogPlan => plan !== null);
}

export async function getCatalogSummary(): Promise<CatalogSummary> {
  const allPlans = await getCatalogPlans();

  let familyCount = 0;
  const familySavings: number[] = [];
  const byCategory: Record<PlanCategory, number> = {
    streaming: 0,
    music: 0,
    cloud: 0,
    productivity: 0,
  };

  for (const plan of allPlans) {
    if (plan.track === "family") {
      familyCount += 1;
      byCategory[plan.category] = (byCategory[plan.category] ?? 0) + 1;
      if (plan.savingsPercent !== null) {
        familySavings.push(plan.savingsPercent);
      }
    }
  }

  const familySavingsRange: CatalogSavingsRange | null =
    familySavings.length > 0
      ? {
          min: Math.min(...familySavings),
          max: Math.max(...familySavings),
        }
      : null;

  return {
    plans: allPlans,
    counts: {
      all: allPlans.length,
      family: familyCount,
      byCategory,
    },
    familySavingsRange,
  };
}

async function fetchCachedPlanBySlug(
  slug: string
): Promise<CatalogPlan | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_CACHE_TAG, `catalog-plan-${slug}`);

  const db = getDb();
  const row = await db.query.plans.findFirst({
    where: and(eq(plans.slug, slug), eq(plans.isActive, true)),
    columns: PLAN_PUBLIC_COLUMNS,
    with: {
      tiers: {
        where: eq(planTiers.isActive, true),
        orderBy: [asc(planTiers.sortOrder)],
        columns: TIER_PUBLIC_COLUMNS,
      },
    },
  });

  if (!row) {
    return null;
  }

  return mapPlanRowToCatalogPlan(row);
}

export async function getCatalogPlanBySlug(
  slug: string
): Promise<CatalogPlan | null> {
  const parsed = planSlugSchema.safeParse(slug);
  if (!parsed.success) {
    return null;
  }

  return fetchCachedPlanBySlug(parsed.data);
}

export async function resolveCatalogPlanTier(
  slug: string,
  tierKey?: string
): Promise<{ plan: CatalogPlan; tier: CatalogTier } | null> {
  const plan = await getCatalogPlanBySlug(slug);
  if (!plan) {
    return null;
  }

  const parsedTier = tierKey ? tierKeySchema.safeParse(tierKey) : null;
  const matchedTier =
    parsedTier?.success
      ? plan.tiers.find((tier) => tier.tierKey === parsedTier.data)
      : undefined;

  const fallbackTier =
    plan.tiers.find((tier) => tier.tierKey === plan.defaultTierKey) ??
    plan.tiers[0];

  const resolvedTier = matchedTier ?? fallbackTier;
  if (!resolvedTier) {
    return null;
  }

  return { plan, tier: resolvedTier };
}
