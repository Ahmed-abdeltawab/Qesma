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
  ownerWaitlist,
  plans,
} from "@/db/schema";
import { getSiteUrl } from "@/lib/env";
import { isOrderExpired } from "@/lib/formatters";
import { RECEIPTS_BUCKET, getSupabaseAdmin } from "@/lib/supabase-admin";
import { assertAdminSession } from "./auth";
import { computeAdminKpi, computeAdminMetrics } from "./metrics-calculator";
import { orderIdSchema } from "./schemas";
import type {
  AdminDashboardPayload,
  AdminOrderDetail,
  AdminOrderListItem,
  AdminOwnerListingItem,
  AdminWaitlistItem,
} from "./types";

const EXPIRING_SOON_WINDOW_MS = 48 * 60 * 60 * 1000;

function resolveReceiptMimeType(
  storagePath: string,
  blobType: string | undefined
): string {
  if (
    blobType === "image/png" ||
    blobType === "image/jpeg" ||
    blobType === "image/webp"
  ) {
    return blobType;
  }

  const lower = storagePath.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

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

  const [orderRows, ownerListingRows, waitlistRows, funnelCounts] =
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
          ownerDisplayName: ownerListings.ownerDisplayName,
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
        .orderBy(desc(ownerListings.createdAt))
        .catch(() => []),
      db.query.ownerWaitlist.findMany({
        orderBy: [desc(ownerWaitlist.createdAt)],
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
      ownerDisplayName: row.ownerDisplayName,
      totalSeats: row.totalSeats,
      occupiedSeats: row.occupiedSeats,
      payoutMethod: row.payoutMethod,
      payoutAccount: row.payoutAccount,
      whatsappE164: row.whatsappE164,
      notes: row.notes,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
    })
  );

  const mappedWaitlist: AdminWaitlistItem[] = waitlistRows.map((row) => ({
    id: row.id,
    serviceName: row.serviceName,
    availableSeats: row.availableSeats,
    whatsappE164: row.whatsappE164,
    notes: row.notes,
    contactedAt: toIso(row.contactedAt),
    createdAt: row.createdAt.toISOString(),
  }));

  const funnelMap = new Map<FunnelEventType, number>();
  for (const row of funnelCounts) {
    funnelMap.set(row.eventType, Number(row.count) || 0);
  }

  const metrics = computeAdminMetrics(mappedOrders, mappedWaitlist, {
    planViewed: funnelMap.get("plan_viewed") ?? 0,
    checkoutStarted: funnelMap.get("checkout_started") ?? 0,
    receiptUploaded: funnelMap.get("receipt_uploaded") ?? 0,
    ownerWaitlistSubmitted: funnelMap.get("owner_waitlist_submitted") ?? 0,
    whatsappClicked: funnelMap.get("whatsapp_clicked") ?? 0,
    trackingViewed: funnelMap.get("tracking_viewed") ?? 0,
  });

  return {
    orders: mappedOrders,
    kpi,
    ownerListings: mappedOwnerListings,
    waitlist: mappedWaitlist,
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
    activatedAt: toIso(row.activatedAt),
    expiresAt: toIso(row.expiresAt),
    rejectedAt: toIso(row.rejectedAt),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    isExpired: expired,
    isExpiringSoon: expiringSoon,
    receiptUrl: `/api/admin/orders/${row.id}/receipt`,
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

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage
    .from(RECEIPTS_BUCKET)
    .download(orderRow.receiptStoragePath);

  if (error || !data) {
    console.error(
      `Failed to download receipt "${orderRow.receiptStoragePath}":`,
      error?.message
    );
    return {
      ok: false,
      status: 502,
      code: "RECEIPT_DOWNLOAD_FAILED",
      error: "تعذر تحميل صورة الإيصال من المخزن.",
    };
  }

  const arrayBuffer = await data.arrayBuffer();
  const contentType = resolveReceiptMimeType(
    orderRow.receiptStoragePath,
    data.type
  );

  return {
    ok: true,
    data: arrayBuffer,
    contentType,
  };
}
