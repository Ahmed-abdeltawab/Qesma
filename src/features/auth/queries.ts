import "server-only";
import { desc, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { getOwnerListingsForUser } from "@/features/owner-listings/queries";
import {
  ensureUserProfile,
  getVerifiedSupabaseUser,
  mapSupabaseUserToAuthUser,
} from "./session";
import type { AccountDashboardData } from "./types";

const ACCOUNT_ORDERS_LIMIT = 50;

export async function getAccountDashboardData(): Promise<AccountDashboardData | null> {
  const user = await getVerifiedSupabaseUser();
  if (!user || !user.email) {
    return null;
  }

  const normalizedEmail = user.email.trim().toLowerCase();
  const authUser =
    (await ensureUserProfile(user).catch((err) => {
      console.error("ensureUserProfile failed in account query:", err);
      return null;
    })) ?? mapSupabaseUserToAuthUser(user);

  if (!authUser) {
    return null;
  }

  const db = getDb();
  const isConfirmed = Boolean(user.email_confirmed_at);

  const orderFilter = isConfirmed
    ? or(eq(orders.userId, user.id), eq(orders.customerEmail, normalizedEmail))
    : eq(orders.userId, user.id);

  const [rows, ownerListings] = await Promise.all([
    db
      .select({
        id: orders.id,
        orderCode: orders.orderCode,
        trackingToken: orders.trackingToken,
        planNameSnapshot: orders.planNameSnapshot,
        tierLabelSnapshot: orders.tierLabelSnapshot,
        amountEgp: orders.amountEgp,
        status: orders.status,
        createdAt: orders.createdAt,
        expiresAt: orders.expiresAt,
      })
      .from(orders)
      .where(orderFilter)
      .orderBy(desc(orders.createdAt))
      .limit(ACCOUNT_ORDERS_LIMIT),
    getOwnerListingsForUser(user.id).catch(() => []),
  ]);

  return {
    user: authUser,
    orders: rows.map((row) => ({
      id: row.id,
      orderCode: row.orderCode,
      trackingToken: row.trackingToken,
      planNameSnapshot: row.planNameSnapshot,
      tierLabelSnapshot: row.tierLabelSnapshot,
      amountEgp: row.amountEgp,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    })),
    ownerListings,
  };
}
