import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  type FunnelEventType,
  type OrderStatus,
  funnelEvents,
  orderStatusEvents,
  orders,
  ownerListings,
  plans,
  userProfiles,
} from "@/db/schema";
import { getSiteUrl } from "@/lib/env";
import { isOrderExpired } from "@/lib/formatters";
import { downloadPrivateImage } from "@/lib/image-storage";
import { OWNER_PROOFS_BUCKET, RECEIPTS_BUCKET } from "@/lib/supabase-admin";
import { assertAdminSession } from "./auth";
import { computeAdminKpi, computeAdminMetrics } from "./metrics-calculator";
import { listingIdSchema, orderIdSchema } from "./schemas";
import type {
  AdminDashboardPayload,
  AdminOrderDetail,
  AdminOrderListItem,
  AdminOwnerListingItem,
} from "./types";

const EXPIRING_SOON_WINDOW_MS = 48 * 60 * 60 * 1000;

function toIso(date: Date | null | undefined): string | null {
  return date ? date.toISOString() : null;
}

function computeIsExpiringSoon(
  status: OrderStatus,
  expiresAt: Date | null,
  now: Date
): boolean {
  if (status !== "active" || !expiresAt) return false;
  const diff = expiresAt.getTime() - now.getTime();
  return diff >= 0 && diff <= EXPIRING_SOON_WINDOW_MS;
}

export async function getAdminDashboardPayload(): Promise<AdminDashboardPayload> {
  await assertAdminSession();

  const db = getDb();
  const now = new Date();

  const [orderRows, ownerListingRows, funnelCounts] =
    await Promise.all([
      db.query.orders.findMany({
        orderBy: [desc(orders.createdAt)],
        with: {
          plan: {
            columns: {
              slug: true,
              track: true,
              iconKey: true,
            },
          },
          planTier: {
            columns: {
              tierKey: true,
            },
          },
        },
      }),
      db
        .select({
          id: ownerListings.id,
          planId: ownerListings.planId,
          planSlug: plans.slug,
          planName: plans.name,
          planIconKey: plans.iconKey,
          ownerPayoutPerSeatEgp: plans.ownerPayoutPerSeatEgp,
          ownerDisplayName: ownerListings.ownerDisplayName,
          ownerEmail: userProfiles.email,
          totalSeats: ownerListings.totalSeats,
          occupiedSeats: ownerListings.occupiedSeats,
          payoutMethod: ownerListings.payoutMethod,
          payoutAccount: ownerListings.payoutAccount,
          whatsappE164: ownerListings.whatsappE164,
          proofStoragePath: ownerListings.proofStoragePath,
          rejectionReason: ownerListings.rejectionReason,
          adminNote: ownerListings.adminNote,
          reviewedAt: ownerListings.reviewedAt,
          rejectedAt: ownerListings.rejectedAt,
          notes: ownerListings.notes,
          status: ownerListings.status,
          pausedByAdmin: ownerListings.pausedByAdmin,
          createdAt: ownerListings.createdAt,
        })
        .from(ownerListings)
        .innerJoin(plans, eq(ownerListings.planId, plans.id))
        .innerJoin(
          userProfiles,
          eq(ownerListings.ownerUserId, userProfiles.id)
        )
        .orderBy(
          sql`CASE WHEN ${ownerListings.status} = 'pending_review' THEN 0 ELSE 1 END`,
          desc(ownerListings.createdAt)
        )
        .catch((err) => {
          console.error("Failed to fetch admin ownerListings:", err);
          return [];
        }),
      db
        .select({
          eventType: funnelEvents.eventType,
          count: sql<number>`count(*)::int`,
        })
        .from(funnelEvents)
        .groupBy(funnelEvents.eventType),
    ]);

  const mappedOrders: AdminOrderListItem[] = orderRows.map((row) => {
    const expired = isOrderExpired(
      { status: row.status, expiresAt: row.expiresAt },
      now
    );
    const expiringSoon = computeIsExpiringSoon(row.status, row.expiresAt, now);

    return {
      id: row.id,
      orderCode: row.orderCode,
      trackingToken: row.trackingToken,
      status: row.status,
      ownerListingId: row.ownerListingId,
      planId: row.planId,
      planSlug: row.plan?.slug ?? "",
      planName: row.planNameSnapshot,
      planTrack: row.plan?.track ?? "family",
      planIconKey: row.plan?.iconKey ?? "default",
      tierKey: row.planTier?.tierKey ?? "monthly",
      tierLabel: row.tierLabelSnapshot,
      durationDays: row.durationDaysSnapshot,
      amountEgp: row.amountEgp,
      unitCostEgp: row.unitCostEgpSnapshot,
      paymentMethod: row.paymentMethod,
      customerEmail: row.customerEmail,
      customerWhatsappE164: row.customerWhatsappE164,
      fulfillmentAccountLabel: row.fulfillmentAccountLabel,
      adminNote: row.adminNote,
      rejectionReason: row.rejectionReason,
      renewalOfOrderId: row.renewalOfOrderId,
      verifiedAt: toIso(row.verifiedAt),
      inviteSentAt: toIso(row.inviteSentAt),
      ownerResponseMinutes: row.ownerResponseMinutes,
      confirmedBy: row.confirmedBy,
      hasInviteProof: Boolean(row.inviteProofStoragePath),
      activatedAt: toIso(row.activatedAt),
      expiresAt: toIso(row.expiresAt),
      rejectedAt: toIso(row.rejectedAt),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      isExpired: expired,
      isExpiringSoon: expiringSoon,
    };
  });

  const kpi = computeAdminKpi(mappedOrders);

  const mappedOwnerListings: AdminOwnerListingItem[] = ownerListingRows.map(
    (row) => ({
      id: row.id,
      planId: row.planId,
      planSlug: row.planSlug,
      planName: row.planName,
      planIconKey: row.planIconKey,
      ownerPayoutPerSeatEgp: row.ownerPayoutPerSeatEgp,
      ownerDisplayName: row.ownerDisplayName,
      ownerEmail: row.ownerEmail,
      totalSeats: row.totalSeats,
      occupiedSeats: row.occupiedSeats,
      payoutMethod: row.payoutMethod,
      payoutAccount: row.payoutAccount,
      whatsappE164: row.whatsappE164,
      notes: row.notes,
      status: row.status,
      pausedByAdmin: row.pausedByAdmin,
      hasProof: Boolean(row.proofStoragePath),
      proofUrl: row.proofStoragePath
        ? `/api/admin/listings/${row.id}/proof`
        : null,
      rejectionReason: row.rejectionReason,
      adminNote: row.adminNote,
      reviewedAt: toIso(row.reviewedAt),
      rejectedAt: toIso(row.rejectedAt),
      createdAt: row.createdAt.toISOString(),
    })
  );

  const funnelMap = new Map<FunnelEventType, number>();
  for (const row of funnelCounts) {
    funnelMap.set(row.eventType, Number(row.count) || 0);
  }

  const metrics = computeAdminMetrics(mappedOrders, {
    planViewed: funnelMap.get("plan_viewed") ?? 0,
    checkoutStarted: funnelMap.get("checkout_started") ?? 0,
    receiptUploaded: funnelMap.get("receipt_uploaded") ?? 0,
    whatsappClicked: funnelMap.get("whatsapp_clicked") ?? 0,
    trackingViewed: funnelMap.get("tracking_viewed") ?? 0,
  });

  return {
    orders: mappedOrders,
    kpi,
    ownerListings: mappedOwnerListings,
    metrics,
    siteUrl: getSiteUrl(),
    fetchedAt: now.toISOString(),
  };
}

export async function getAdminOrderDetail(
  orderId: string
): Promise<AdminOrderDetail | null> {
  await assertAdminSession();

  const parsedId = orderIdSchema.safeParse(orderId);
  if (!parsedId.success) {
    return null;
  }

  const db = getDb();
  const now = new Date();

  const row = await db.query.orders.findFirst({
    where: eq(orders.id, parsedId.data),
    with: {
      plan: {
        columns: {
          slug: true,
          track: true,
          iconKey: true,
        },
      },
      planTier: {
        columns: {
          tierKey: true,
        },
      },
      renewalOf: {
        columns: {
          orderCode: true,
        },
      },
      statusEvents: {
        orderBy: [desc(orderStatusEvents.createdAt)],
      },
    },
  });

  if (!row) {
    return null;
  }

  const expired = isOrderExpired(
    { status: row.status, expiresAt: row.expiresAt },
    now
  );
  const expiringSoon = computeIsExpiringSoon(row.status, row.expiresAt, now);

  return {
    id: row.id,
    orderCode: row.orderCode,
    trackingToken: row.trackingToken,
    status: row.status,
    ownerListingId: row.ownerListingId,
    planId: row.planId,
    planSlug: row.plan?.slug ?? "",
    planName: row.planNameSnapshot,
    planTrack: row.plan?.track ?? "family",
    planIconKey: row.plan?.iconKey ?? "default",
    tierKey: row.planTier?.tierKey ?? "monthly",
    tierLabel: row.tierLabelSnapshot,
    durationDays: row.durationDaysSnapshot,
    amountEgp: row.amountEgp,
    unitCostEgp: row.unitCostEgpSnapshot,
    paymentMethod: row.paymentMethod,
    customerEmail: row.customerEmail,
    customerWhatsappE164: row.customerWhatsappE164,
    fulfillmentAccountLabel: row.fulfillmentAccountLabel,
    adminNote: row.adminNote,
    rejectionReason: row.rejectionReason,
    renewalOfOrderId: row.renewalOfOrderId,
    renewalOfOrderCode: row.renewalOf?.orderCode ?? null,
    verifiedAt: toIso(row.verifiedAt),
    inviteSentAt: toIso(row.inviteSentAt),
    ownerResponseMinutes: row.ownerResponseMinutes,
    confirmedBy: row.confirmedBy,
    hasInviteProof: Boolean(row.inviteProofStoragePath),
    activatedAt: toIso(row.activatedAt),
    expiresAt: toIso(row.expiresAt),
    rejectedAt: toIso(row.rejectedAt),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    isExpired: expired,
    isExpiringSoon: expiringSoon,
    receiptUrl: `/api/admin/orders/${row.id}/receipt`,
    inviteProofUrl: row.inviteProofStoragePath
      ? `/api/admin/orders/${row.id}/invite-proof`
      : null,
    statusEvents: row.statusEvents.map((ev) => ({
      id: ev.id,
      fromStatus: ev.fromStatus,
      toStatus: ev.toStatus,
      note: ev.note,
      createdAt: ev.createdAt.toISOString(),
    })),
  };
}

export type AdminOrderReceiptResult =
  | {
      ok: true;
      data: ArrayBuffer;
      contentType: string;
    }
  | {
      ok: false;
      status: 400 | 404 | 502;
      code: "INVALID_ORDER_ID" | "ORDER_NOT_FOUND" | "RECEIPT_DOWNLOAD_FAILED";
      error: string;
    };

export async function getAdminOrderReceipt(
  orderId: string
): Promise<AdminOrderReceiptResult> {
  await assertAdminSession();

  const parsed = orderIdSchema.safeParse(orderId);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_ORDER_ID",
      error: "معرّف الطلب غير صالح.",
    };
  }

  const db = getDb();
  const orderRow = await db.query.orders.findFirst({
    where: eq(orders.id, parsed.data),
    columns: {
      id: true,
      receiptStoragePath: true,
    },
  });

  if (!orderRow) {
    return {
      ok: false,
      status: 404,
      code: "ORDER_NOT_FOUND",
      error: "الطلب غير موجود.",
    };
  }

  const downloaded = await downloadPrivateImage(
    RECEIPTS_BUCKET,
    orderRow.receiptStoragePath
  );

  if (!downloaded) {
    return {
      ok: false,
      status: 502,
      code: "RECEIPT_DOWNLOAD_FAILED",
      error: "تعذر تحميل صورة الإيصال من المخزن.",
    };
  }

  return {
    ok: true,
    data: downloaded.data,
    contentType: downloaded.contentType,
  };
}

export async function getAdminOwnerListingDetail(
  listingId: string
): Promise<AdminOwnerListingItem | null> {
  await assertAdminSession();

  const parsed = listingIdSchema.safeParse(listingId);
  if (!parsed.success) {
    return null;
  }

  const db = getDb();
  const [row] = await db
    .select({
      id: ownerListings.id,
      planId: ownerListings.planId,
      planSlug: plans.slug,
      planName: plans.name,
      planIconKey: plans.iconKey,
      ownerPayoutPerSeatEgp: plans.ownerPayoutPerSeatEgp,
      ownerDisplayName: ownerListings.ownerDisplayName,
      ownerEmail: userProfiles.email,
      totalSeats: ownerListings.totalSeats,
      occupiedSeats: ownerListings.occupiedSeats,
      payoutMethod: ownerListings.payoutMethod,
      payoutAccount: ownerListings.payoutAccount,
      whatsappE164: ownerListings.whatsappE164,
      proofStoragePath: ownerListings.proofStoragePath,
      rejectionReason: ownerListings.rejectionReason,
      adminNote: ownerListings.adminNote,
      reviewedAt: ownerListings.reviewedAt,
      rejectedAt: ownerListings.rejectedAt,
      notes: ownerListings.notes,
      status: ownerListings.status,
      pausedByAdmin: ownerListings.pausedByAdmin,
      createdAt: ownerListings.createdAt,
    })
    .from(ownerListings)
    .innerJoin(plans, eq(ownerListings.planId, plans.id))
    .innerJoin(userProfiles, eq(ownerListings.ownerUserId, userProfiles.id))
    .where(eq(ownerListings.id, parsed.data))
    .limit(1);

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    planId: row.planId,
    planSlug: row.planSlug,
    planName: row.planName,
    planIconKey: row.planIconKey,
    ownerPayoutPerSeatEgp: row.ownerPayoutPerSeatEgp,
    ownerDisplayName: row.ownerDisplayName,
    ownerEmail: row.ownerEmail,
    totalSeats: row.totalSeats,
    occupiedSeats: row.occupiedSeats,
    payoutMethod: row.payoutMethod,
    payoutAccount: row.payoutAccount,
    whatsappE164: row.whatsappE164,
    notes: row.notes,
    status: row.status,
    pausedByAdmin: row.pausedByAdmin,
    hasProof: Boolean(row.proofStoragePath),
    proofUrl: row.proofStoragePath
      ? `/api/admin/listings/${row.id}/proof`
      : null,
    rejectionReason: row.rejectionReason,
    adminNote: row.adminNote,
    reviewedAt: toIso(row.reviewedAt),
    rejectedAt: toIso(row.rejectedAt),
    createdAt: row.createdAt.toISOString(),
  };
}

export type AdminOwnerListingProofResult =
  | {
      ok: true;
      data: ArrayBuffer;
      contentType: string;
    }
  | {
      ok: false;
      status: 400 | 404 | 502;
      code:
        | "INVALID_LISTING_ID"
        | "LISTING_NOT_FOUND"
        | "PROOF_NOT_FOUND"
        | "PROOF_DOWNLOAD_FAILED";
      error: string;
    };

export async function getAdminOwnerListingProof(
  listingId: string
): Promise<AdminOwnerListingProofResult> {
  await assertAdminSession();

  const parsed = listingIdSchema.safeParse(listingId);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_LISTING_ID",
      error: "معرّف العرض غير صالح.",
    };
  }

  const db = getDb();
  const [row] = await db
    .select({
      id: ownerListings.id,
      proofStoragePath: ownerListings.proofStoragePath,
    })
    .from(ownerListings)
    .where(eq(ownerListings.id, parsed.data))
    .limit(1);

  if (!row) {
    return {
      ok: false,
      status: 404,
      code: "LISTING_NOT_FOUND",
      error: "العرض غير موجود.",
    };
  }

  if (!row.proofStoragePath) {
    return {
      ok: false,
      status: 404,
      code: "PROOF_NOT_FOUND",
      error: "لا توجد صورة إثبات مرفقة لهذا العرض.",
    };
  }

  const downloaded = await downloadPrivateImage(
    OWNER_PROOFS_BUCKET,
    row.proofStoragePath
  );

  if (!downloaded) {
    return {
      ok: false,
      status: 502,
      code: "PROOF_DOWNLOAD_FAILED",
      error: "تعذر تحميل صورة إثبات الاشتراك من المخزن.",
    };
  }

  return {
    ok: true,
    data: downloaded.data,
    contentType: downloaded.contentType,
  };
}

export type AdminOrderInviteProofResult =
  | {
      ok: true;
      data: ArrayBuffer;
      contentType: string;
    }
  | {
      ok: false;
      status: 400 | 404 | 502;
      code:
        | "INVALID_ORDER_ID"
        | "ORDER_NOT_FOUND"
        | "PROOF_NOT_FOUND"
        | "PROOF_DOWNLOAD_FAILED";
      error: string;
    };

export async function getAdminOrderInviteProof(
  orderId: string
): Promise<AdminOrderInviteProofResult> {
  await assertAdminSession();

  const parsed = orderIdSchema.safeParse(orderId);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_ORDER_ID",
      error: "معرّف الطلب غير صالح.",
    };
  }

  const db = getDb();
  const [row] = await db
    .select({
      id: orders.id,
      inviteProofStoragePath: orders.inviteProofStoragePath,
    })
    .from(orders)
    .where(eq(orders.id, parsed.data))
    .limit(1);

  if (!row) {
    return {
      ok: false,
      status: 404,
      code: "ORDER_NOT_FOUND",
      error: "الطلب غير موجود.",
    };
  }

  if (!row.inviteProofStoragePath) {
    return {
      ok: false,
      status: 404,
      code: "PROOF_NOT_FOUND",
      error: "لم يرفق المالك صورة إثبات لإرسال الدعوة.",
    };
  }

  const downloaded = await downloadPrivateImage(
    OWNER_PROOFS_BUCKET,
    row.inviteProofStoragePath
  );

  if (!downloaded) {
    return {
      ok: false,
      status: 502,
      code: "PROOF_DOWNLOAD_FAILED",
      error: "تعذر تحميل صورة إثبات الدعوة من المخزن.",
    };
  }

  return {
    ok: true,
    data: downloaded.data,
    contentType: downloaded.contentType,
  };
}
