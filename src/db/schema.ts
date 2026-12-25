import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const PLAN_TRACKS = ["family"] as const;
export type PlanTrack = (typeof PLAN_TRACKS)[number];

export const PLAN_CATEGORIES = [
  "streaming",
  "music",
  "cloud",
  "productivity",
] as const;
export type PlanCategory = (typeof PLAN_CATEGORIES)[number];

export const OWNER_LISTING_STATUSES = [
  "pending_review",
  "active",
  "paused",
  "full",
  "rejected",
] as const;
export type OwnerListingStatus = (typeof OWNER_LISTING_STATUSES)[number];

export const TIER_KEYS = ["monthly"] as const;
export type TierKey = (typeof TIER_KEYS)[number];

export const PAYMENT_METHODS = ["instapay", "vodafone_cash"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const ORDER_STATUSES = [
  "pending_review",
  "payment_verified",
  "invite_sent",
  "active",
  "rejected",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_CONFIRMED_BY_ACTORS = [
  "subscriber",
  "admin",
  "auto_48h",
] as const;
export type OrderConfirmedBy = (typeof ORDER_CONFIRMED_BY_ACTORS)[number];

export const FUNNEL_EVENT_TYPES = [
  "plan_viewed",
  "checkout_started",
  "receipt_uploaded",
  "owner_listing_created",
  "whatsapp_clicked",
  "tracking_viewed",
] as const;
export type FunnelEventType = (typeof FUNNEL_EVENT_TYPES)[number];

export const plans = pgTable(
  "plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    track: text("track", { enum: PLAN_TRACKS }).notNull(),
    category: text("category", { enum: PLAN_CATEGORIES })
      .notNull()
      .default("streaming"),
    maxShareableSeats: integer("max_shareable_seats").notNull().default(5),
    ownerPayoutPerSeatEgp: integer("owner_payout_per_seat_egp")
      .notNull()
      .default(40),
    name: text("name").notNull(),
    subtitle: text("subtitle").notNull(),
    badgeText: text("badge_text"),
    iconKey: text("icon_key").notNull(),
    officialMonthlyPriceEgp: integer("official_monthly_price_egp"),
    guarantees: jsonb("guarantees")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("plans_track_active_sort_idx").on(t.track, t.isActive, t.sortOrder),
    index("plans_category_active_sort_idx").on(
      t.category,
      t.isActive,
      t.sortOrder
    ),
    check("plans_track_check", sql`${t.track} IN ('family')`),
    check(
      "plans_category_check",
      sql`${t.category} IN ('streaming', 'music', 'cloud', 'productivity')`
    ),
    check(
      "plans_max_seats_range_check",
      sql`${t.maxShareableSeats} BETWEEN 1 AND 10`
    ),
    check(
      "plans_owner_payout_positive_check",
      sql`${t.ownerPayoutPerSeatEgp} > 0`
    ),
    check(
      "plans_official_price_positive_check",
      sql`${t.officialMonthlyPriceEgp} IS NULL OR ${t.officialMonthlyPriceEgp} > 0`
    ),
  ]
).enableRLS();

export const planTiers = pgTable(
  "plan_tiers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => plans.id, { onDelete: "cascade" }),
    tierKey: text("tier_key", { enum: TIER_KEYS }).notNull(),
    label: text("label").notNull(),
    periodText: text("period_text").notNull(),
    durationDays: integer("duration_days").notNull(),
    priceEgp: integer("price_egp").notNull(),
    unitCostEgp: integer("unit_cost_egp"),
    isDefault: boolean("is_default").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("plan_tiers_plan_tier_uq").on(t.planId, t.tierKey),
    unique("plan_tiers_id_plan_id_uq").on(t.id, t.planId),
    uniqueIndex("plan_tiers_one_default_per_plan_idx")
      .on(t.planId)
      .where(sql`${t.isDefault} = true`),
    check(
      "plan_tiers_tier_key_check",
      sql`${t.tierKey} IN ('monthly')`
    ),
    check("plan_tiers_duration_positive_check", sql`${t.durationDays} > 0`),
    check("plan_tiers_price_positive_check", sql`${t.priceEgp} > 0`),
    check(
      "plan_tiers_unit_cost_non_negative_check",
      sql`${t.unitCostEgp} IS NULL OR ${t.unitCostEgp} >= 0`
    ),
  ]
).enableRLS();

export const userProfiles = pgTable(
  "user_profiles",
  {
    id: uuid("id").primaryKey(),
    email: text("email").notNull().unique(),
    fullName: text("full_name").notNull(),
    whatsappE164: text("whatsapp_e164"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("user_profiles_email_idx").on(t.email)]
).enableRLS();

export const ownerListings = pgTable(
  "owner_listings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerUserId: uuid("owner_user_id")
      .notNull()
      .references(() => userProfiles.id, { onDelete: "cascade" }),
    planId: uuid("plan_id")
      .notNull()
      .references(() => plans.id, { onDelete: "restrict" }),
    ownerDisplayName: text("owner_display_name").notNull(),
    totalSeats: integer("total_seats").notNull(),
    occupiedSeats: integer("occupied_seats").notNull().default(0),
    payoutMethod: text("payout_method", { enum: PAYMENT_METHODS }),
    payoutAccount: text("payout_account"),
    whatsappE164: text("whatsapp_e164").notNull(),
    proofStoragePath: text("proof_storage_path"),
    rejectionReason: text("rejection_reason"),
    adminNote: text("admin_note"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    rejectedAt: timestamp("rejected_at", { withTimezone: true }),
    notes: text("notes"),
    status: text("status", { enum: OWNER_LISTING_STATUSES })
      .notNull()
      .default("pending_review"),
    pausedByAdmin: boolean("paused_by_admin").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("owner_listings_plan_status_idx").on(
      t.planId,
      t.status,
      t.createdAt
    ),
    index("owner_listings_owner_user_idx").on(t.ownerUserId, t.createdAt),
    index("owner_listings_status_created_idx").on(t.status, t.createdAt),
    uniqueIndex("owner_listings_one_open_per_owner_plan_uq")
      .on(t.ownerUserId, t.planId)
      .where(
        sql`${t.status} IN ('pending_review', 'active', 'paused', 'full')`
      ),
    check(
      "owner_listings_total_seats_check",
      sql`${t.totalSeats} BETWEEN 1 AND 10`
    ),
    check(
      "owner_listings_occupied_seats_check",
      sql`${t.occupiedSeats} >= 0 AND ${t.occupiedSeats} <= ${t.totalSeats}`
    ),
    check(
      "owner_listings_payout_method_check",
      sql`${t.payoutMethod} IS NULL OR ${t.payoutMethod} IN ('instapay', 'vodafone_cash')`
    ),
    check(
      "owner_listings_status_check",
      sql`${t.status} IN ('pending_review', 'active', 'paused', 'full', 'rejected')`
    ),
    check(
      "owner_listings_rejected_timestamp_check",
      sql`(${t.status} <> 'rejected') OR (${t.rejectedAt} IS NOT NULL)`
    ),
  ]
).enableRLS();

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderCode: text("order_code").notNull().unique(),
    trackingToken: text("tracking_token").notNull().unique(),
    userId: uuid("user_id"),
    ownerListingId: uuid("owner_listing_id"),
    planId: uuid("plan_id").notNull(),
    planTierId: uuid("plan_tier_id").notNull(),
    renewalOfOrderId: uuid("renewal_of_order_id"),
    planNameSnapshot: text("plan_name_snapshot").notNull(),
    tierLabelSnapshot: text("tier_label_snapshot").notNull(),
    durationDaysSnapshot: integer("duration_days_snapshot").notNull(),
    amountEgp: integer("amount_egp").notNull(),
    unitCostEgpSnapshot: integer("unit_cost_egp_snapshot"),
    customerEmail: text("customer_email").notNull(),
    customerWhatsappE164: text("customer_whatsapp_e164"),
    paymentMethod: text("payment_method", { enum: PAYMENT_METHODS }).notNull(),
    receiptStoragePath: text("receipt_storage_path").notNull(),
    status: text("status", { enum: ORDER_STATUSES })
      .notNull()
      .default("pending_review"),
    fulfillmentAccountLabel: text("fulfillment_account_label"),
    adminNote: text("admin_note"),
    rejectionReason: text("rejection_reason"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    inviteSentAt: timestamp("invite_sent_at", { withTimezone: true }),
    inviteProofStoragePath: text("invite_proof_storage_path"),
    ownerResponseMinutes: integer("owner_response_minutes"),
    confirmedBy: text("confirmed_by", { enum: ORDER_CONFIRMED_BY_ACTORS }),
    activatedAt: timestamp("activated_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    rejectedAt: timestamp("rejected_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    foreignKey({
      columns: [t.planTierId, t.planId],
      foreignColumns: [planTiers.id, planTiers.planId],
      name: "orders_plan_tier_plan_fk",
    }).onDelete("restrict"),
    foreignKey({
      columns: [t.renewalOfOrderId],
      foreignColumns: [t.id],
      name: "orders_renewal_of_order_fk",
    }).onDelete("set null"),
    foreignKey({
      columns: [t.userId],
      foreignColumns: [userProfiles.id],
      name: "orders_user_id_fk",
    }).onDelete("set null"),
    foreignKey({
      columns: [t.ownerListingId],
      foreignColumns: [ownerListings.id],
      name: "orders_owner_listing_fk",
    }).onDelete("set null"),
    index("orders_status_created_idx").on(t.status, t.createdAt),
    index("orders_customer_whatsapp_idx").on(t.customerWhatsappE164),
    index("orders_user_id_idx").on(t.userId),
    index("orders_owner_listing_idx").on(t.ownerListingId),
    index("orders_owner_listing_status_idx").on(
      t.ownerListingId,
      t.status,
      t.createdAt
    ),
    index("orders_plan_id_idx").on(t.planId),
    index("orders_plan_tier_plan_idx").on(t.planTierId, t.planId),
    index("orders_renewal_of_order_idx").on(t.renewalOfOrderId),
    index("orders_active_expires_at_idx")
      .on(t.expiresAt)
      .where(sql`${t.status} = 'active'`),
    check(
      "orders_payment_method_check",
      sql`${t.paymentMethod} IN ('instapay', 'vodafone_cash')`
    ),
    check(
      "orders_status_check",
      sql`${t.status} IN ('pending_review', 'payment_verified', 'invite_sent', 'active', 'rejected', 'cancelled')`
    ),
    check("orders_amount_positive_check", sql`${t.amountEgp} > 0`),
    check(
      "orders_duration_positive_check",
      sql`${t.durationDaysSnapshot} > 0`
    ),
    check(
      "orders_unit_cost_non_negative_check",
      sql`${t.unitCostEgpSnapshot} IS NULL OR ${t.unitCostEgpSnapshot} >= 0`
    ),
    check(
      "orders_owner_response_minutes_check",
      sql`${t.ownerResponseMinutes} IS NULL OR ${t.ownerResponseMinutes} >= 0`
    ),
    check(
      "orders_confirmed_by_check",
      sql`${t.confirmedBy} IS NULL OR ${t.confirmedBy} IN ('subscriber', 'admin', 'auto_48h')`
    ),
    check(
      "orders_active_timestamps_check",
      sql`(${t.status} <> 'active') OR (${t.activatedAt} IS NOT NULL AND ${t.expiresAt} IS NOT NULL)`
    ),
    check(
      "orders_rejected_timestamp_check",
      sql`(${t.status} <> 'rejected') OR (${t.rejectedAt} IS NOT NULL)`
    ),
  ]
).enableRLS();

export const orderStatusEvents = pgTable(
  "order_status_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: text("from_status", { enum: ORDER_STATUSES }),
    toStatus: text("to_status", { enum: ORDER_STATUSES }).notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("order_status_events_order_created_idx").on(t.orderId, t.createdAt),
    check(
      "order_status_events_from_check",
      sql`${t.fromStatus} IS NULL OR ${t.fromStatus} IN ('pending_review', 'payment_verified', 'invite_sent', 'active', 'rejected', 'cancelled')`
    ),
    check(
      "order_status_events_to_check",
      sql`${t.toStatus} IN ('pending_review', 'payment_verified', 'invite_sent', 'active', 'rejected', 'cancelled')`
    ),
  ]
).enableRLS();

export const funnelEvents = pgTable(
  "funnel_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventType: text("event_type", { enum: FUNNEL_EVENT_TYPES }).notNull(),
    planSlug: text("plan_slug"),
    tierKey: text("tier_key", { enum: TIER_KEYS }),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    sessionId: text("session_id").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("funnel_events_type_created_idx").on(t.eventType, t.createdAt),
    index("funnel_events_plan_slug_idx").on(t.planSlug),
    index("funnel_events_order_id_idx").on(t.orderId),
    check(
      "funnel_events_type_check",
      sql`${t.eventType} IN ('plan_viewed', 'checkout_started', 'receipt_uploaded', 'owner_listing_created', 'whatsapp_clicked', 'tracking_viewed')`
    ),
    check(
      "funnel_events_tier_key_check",
      sql`${t.tierKey} IS NULL OR ${t.tierKey} IN ('monthly')`
    ),
  ]
).enableRLS();

export const plansRelations = relations(plans, ({ many }) => ({
  tiers: many(planTiers),
  orders: many(orders),
  ownerListings: many(ownerListings),
}));

export const planTiersRelations = relations(planTiers, ({ one, many }) => ({
  plan: one(plans, {
    fields: [planTiers.planId],
    references: [plans.id],
  }),
  orders: many(orders),
}));

export const userProfilesRelations = relations(userProfiles, ({ many }) => ({
  orders: many(orders),
  ownerListings: many(ownerListings),
}));

export const ownerListingsRelations = relations(
  ownerListings,
  ({ one, many }) => ({
    owner: one(userProfiles, {
      fields: [ownerListings.ownerUserId],
      references: [userProfiles.id],
    }),
    plan: one(plans, {
      fields: [ownerListings.planId],
      references: [plans.id],
    }),
    orders: many(orders),
  })
);

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(userProfiles, {
    fields: [orders.userId],
    references: [userProfiles.id],
  }),
  ownerListing: one(ownerListings, {
    fields: [orders.ownerListingId],
    references: [ownerListings.id],
  }),
  plan: one(plans, {
    fields: [orders.planId],
    references: [plans.id],
  }),
  planTier: one(planTiers, {
    fields: [orders.planTierId],
    references: [planTiers.id],
  }),
  renewalOf: one(orders, {
    fields: [orders.renewalOfOrderId],
    references: [orders.id],
    relationName: "order_renewals",
  }),
  renewals: many(orders, {
    relationName: "order_renewals",
  }),
  statusEvents: many(orderStatusEvents),
  funnelEvents: many(funnelEvents),
}));

export const orderStatusEventsRelations = relations(
  orderStatusEvents,
  ({ one }) => ({
    order: one(orders, {
      fields: [orderStatusEvents.orderId],
      references: [orders.id],
    }),
  })
);

export const funnelEventsRelations = relations(funnelEvents, ({ one }) => ({
  order: one(orders, {
    fields: [funnelEvents.orderId],
    references: [orders.id],
  }),
}));

export type PlanRecord = typeof plans.$inferSelect;
export type NewPlanRecord = typeof plans.$inferInsert;

export type PlanTierRecord = typeof planTiers.$inferSelect;
export type NewPlanTierRecord = typeof planTiers.$inferInsert;

export type UserProfileRecord = typeof userProfiles.$inferSelect;
export type NewUserProfileRecord = typeof userProfiles.$inferInsert;

export type OwnerListingRecord = typeof ownerListings.$inferSelect;
export type NewOwnerListingRecord = typeof ownerListings.$inferInsert;

export type OrderRecord = typeof orders.$inferSelect;
export type NewOrderRecord = typeof orders.$inferInsert;

export type OrderStatusEventRecord = typeof orderStatusEvents.$inferSelect;
export type NewOrderStatusEventRecord = typeof orderStatusEvents.$inferInsert;

export type FunnelEventRecord = typeof funnelEvents.$inferSelect;
export type NewFunnelEventRecord = typeof funnelEvents.$inferInsert;
