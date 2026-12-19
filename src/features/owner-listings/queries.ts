import "server-only";
import { and, desc, eq, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { ownerListings, plans } from "@/db/schema";
import type {
  MyOwnerListing,
  PlanAvailabilitySummary,
  PublicOwnerListing,
} from "./types";

function extractFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return "عضو قِسمة";
  const first = trimmed.split(/\s+/)[0];
  return first.slice(0, 32);
}

export async function getPublicListingsForPlan(
  planId: string
): Promise<PublicOwnerListing[]> {
  const db = getDb();

  const rows = await db
    .select({
      id: ownerListings.id,
      planId: ownerListings.planId,
      ownerDisplayName: ownerListings.ownerDisplayName,
      totalSeats: ownerListings.totalSeats,
      occupiedSeats: ownerListings.occupiedSeats,
      notes: ownerListings.notes,
      createdAt: ownerListings.createdAt,
    })
    .from(ownerListings)
    .where(
      and(
        eq(ownerListings.planId, planId),
        eq(ownerListings.status, "active"),
        lt(ownerListings.occupiedSeats, ownerListings.totalSeats)
      )
    )
    .orderBy(desc(ownerListings.createdAt));

  return rows.map((row) => ({
    id: row.id,
    planId: row.planId,
    ownerFirstName: extractFirstName(row.ownerDisplayName),
    totalSeats: row.totalSeats,
    occupiedSeats: row.occupiedSeats,
    availableSeats: Math.max(0, row.totalSeats - row.occupiedSeats),
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function getPlanAvailabilityMap(): Promise<
  Record<string, PlanAvailabilitySummary>
> {
  const db = getDb();

  const rows = await db
    .select({
      planId: ownerListings.planId,
      activeGroupsCount: sql<number>`count(*)::int`,
      openSeatsCount: sql<number>`coalesce(sum(${ownerListings.totalSeats} - ${ownerListings.occupiedSeats}), 0)::int`,
    })
    .from(ownerListings)
    .where(
      and(
        eq(ownerListings.status, "active"),
        lt(ownerListings.occupiedSeats, ownerListings.totalSeats)
      )
    )
    .groupBy(ownerListings.planId);

  const map: Record<string, PlanAvailabilitySummary> = {};
  for (const row of rows) {
    map[row.planId] = {
      activeGroupsCount: Number(row.activeGroupsCount) || 0,
      openSeatsCount: Number(row.openSeatsCount) || 0,
    };
  }
  return map;
}

export async function getOwnerListingsForUser(
  userId: string
): Promise<MyOwnerListing[]> {
  const db = getDb();

  const rows = await db
    .select({
      id: ownerListings.id,
      planId: ownerListings.planId,
      planSlug: plans.slug,
      planName: plans.name,
      planIconKey: plans.iconKey,
      planCategory: plans.category,
      maxShareableSeats: plans.maxShareableSeats,
      ownerPayoutPerSeatEgp: plans.ownerPayoutPerSeatEgp,
      totalSeats: ownerListings.totalSeats,
      occupiedSeats: ownerListings.occupiedSeats,
      payoutMethod: ownerListings.payoutMethod,
      payoutAccount: ownerListings.payoutAccount,
      whatsappE164: ownerListings.whatsappE164,
      notes: ownerListings.notes,
      status: ownerListings.status,
      createdAt: ownerListings.createdAt,
    })
    .from(ownerListings)
    .innerJoin(plans, eq(ownerListings.planId, plans.id))
    .where(eq(ownerListings.ownerUserId, userId))
    .orderBy(desc(ownerListings.createdAt));

  return rows.map((row) => ({
    id: row.id,
    planId: row.planId,
    planSlug: row.planSlug,
    planName: row.planName,
    planIconKey: row.planIconKey,
    planCategory: row.planCategory,
    maxShareableSeats: row.maxShareableSeats,
    ownerPayoutPerSeatEgp: row.ownerPayoutPerSeatEgp,
    totalSeats: row.totalSeats,
    occupiedSeats: row.occupiedSeats,
    availableSeats: Math.max(0, row.totalSeats - row.occupiedSeats),
    payoutMethod: row.payoutMethod,
    payoutAccount: row.payoutAccount,
    whatsappE164: row.whatsappE164,
    notes: row.notes,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function getActiveOwnerListingForCheckout(
  listingId: string,
  planId: string
): Promise<PublicOwnerListing | null> {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(listingId)) {
    return null;
  }

  const db = getDb();

  const [row] = await db
    .select({
      id: ownerListings.id,
      planId: ownerListings.planId,
      ownerDisplayName: ownerListings.ownerDisplayName,
      totalSeats: ownerListings.totalSeats,
      occupiedSeats: ownerListings.occupiedSeats,
      notes: ownerListings.notes,
      createdAt: ownerListings.createdAt,
    })
    .from(ownerListings)
    .where(
      and(
        eq(ownerListings.id, listingId),
        eq(ownerListings.planId, planId),
        eq(ownerListings.status, "active"),
        lt(ownerListings.occupiedSeats, ownerListings.totalSeats)
      )
    )
    .limit(1);

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    planId: row.planId,
    ownerFirstName: extractFirstName(row.ownerDisplayName),
    totalSeats: row.totalSeats,
    occupiedSeats: row.occupiedSeats,
    availableSeats: Math.max(0, row.totalSeats - row.occupiedSeats),
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  };
}
