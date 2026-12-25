import "server-only";
import { and, desc, eq, inArray, lt, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { orders, ownerListings, plans } from "@/db/schema";
import type {
  ActiveOwnerListingForCheckout,
  ExistingOwnerPlanSummary,
  MyOwnerListing,
  OwnerIncomingOrder,
  OwnerVisibleOrderStatus,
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
      proofStoragePath: ownerListings.proofStoragePath,
      rejectionReason: ownerListings.rejectionReason,
      reviewedAt: ownerListings.reviewedAt,
      notes: ownerListings.notes,
      status: ownerListings.status,
      pausedByAdmin: ownerListings.pausedByAdmin,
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
    pausedByAdmin: row.pausedByAdmin,
    hasProof: Boolean(row.proofStoragePath),
    rejectionReason: row.rejectionReason,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function getActiveOwnerListingForCheckout(
  listingId: string,
  planId: string
): Promise<ActiveOwnerListingForCheckout | null> {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(listingId)) {
    return null;
  }

  const db = getDb();

  const [row] = await db
    .select({
      id: ownerListings.id,
      ownerUserId: ownerListings.ownerUserId,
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
    ownerUserId: row.ownerUserId,
    planId: row.planId,
    ownerFirstName: extractFirstName(row.ownerDisplayName),
    totalSeats: row.totalSeats,
    occupiedSeats: row.occupiedSeats,
    availableSeats: Math.max(0, row.totalSeats - row.occupiedSeats),
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getOpenOwnerListingPlanMapForUser(
  userId: string
): Promise<Record<string, ExistingOwnerPlanSummary>> {
  const db = getDb();

  const rows = await db
    .select({
      id: ownerListings.id,
      planSlug: plans.slug,
      status: ownerListings.status,
      totalSeats: ownerListings.totalSeats,
      occupiedSeats: ownerListings.occupiedSeats,
      pausedByAdmin: ownerListings.pausedByAdmin,
    })
    .from(ownerListings)
    .innerJoin(plans, eq(ownerListings.planId, plans.id))
    .where(
      and(
        eq(ownerListings.ownerUserId, userId),
        ne(ownerListings.status, "rejected")
      )
    );

  const map: Record<string, ExistingOwnerPlanSummary> = {};
  for (const row of rows) {
    if (row.status === "rejected") continue;
    map[row.planSlug] = {
      listingId: row.id,
      planSlug: row.planSlug,
      status: row.status,
      totalSeats: row.totalSeats,
      occupiedSeats: row.occupiedSeats,
      pausedByAdmin: row.pausedByAdmin,
    };
  }
  return map;
}

const OWNER_VISIBLE_STATUSES: readonly OwnerVisibleOrderStatus[] = [
  "payment_verified",
  "invite_sent",
  "active",
];

export async function getOwnerIncomingOrdersForUser(
  userId: string
): Promise<OwnerIncomingOrder[]> {
  const db = getDb();

  const rows = await db
    .select({
      id: orders.id,
      orderCode: orders.orderCode,
      ownerListingId: orders.ownerListingId,
      planName: orders.planNameSnapshot,
      planSlug: plans.slug,
      planIconKey: plans.iconKey,
      status: orders.status,
      subscriberEmail: orders.customerEmail,
      ownerPayoutEgp: plans.ownerPayoutPerSeatEgp,
      inviteProofStoragePath: orders.inviteProofStoragePath,
      verifiedAt: orders.verifiedAt,
      inviteSentAt: orders.inviteSentAt,
      activatedAt: orders.activatedAt,
      expiresAt: orders.expiresAt,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(ownerListings, eq(orders.ownerListingId, ownerListings.id))
    .innerJoin(plans, eq(orders.planId, plans.id))
    .where(
      and(
        eq(ownerListings.ownerUserId, userId),
        inArray(orders.status, [...OWNER_VISIBLE_STATUSES])
      )
    )
    .orderBy(
      sql`CASE ${orders.status} WHEN 'payment_verified' THEN 0 WHEN 'invite_sent' THEN 1 ELSE 2 END`,
      sql`CASE WHEN ${orders.status} = 'payment_verified' THEN ${orders.verifiedAt} END ASC NULLS LAST`,
      sql`CASE WHEN ${orders.status} = 'invite_sent' THEN ${orders.inviteSentAt} END DESC NULLS LAST`,
      sql`CASE WHEN ${orders.status} = 'active' THEN ${orders.activatedAt} END DESC NULLS LAST`,
      desc(orders.createdAt)
    );

  return rows
    .filter(
      (
        row
      ): row is typeof row & {
        ownerListingId: string;
        status: OwnerVisibleOrderStatus;
      } =>
        row.ownerListingId !== null &&
        OWNER_VISIBLE_STATUSES.includes(row.status as OwnerVisibleOrderStatus)
    )
    .map((row) => ({
      id: row.id,
      orderCode: row.orderCode,
      ownerListingId: row.ownerListingId,
      planName: row.planName,
      planSlug: row.planSlug,
      planIconKey: row.planIconKey,
      status: row.status,
      subscriberEmail: row.subscriberEmail,
      ownerPayoutEgp: row.ownerPayoutEgp,
      hasInviteProof: Boolean(row.inviteProofStoragePath),
      verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
      inviteSentAt: row.inviteSentAt ? row.inviteSentAt.toISOString() : null,
      activatedAt: row.activatedAt ? row.activatedAt.toISOString() : null,
      expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    }));
}
