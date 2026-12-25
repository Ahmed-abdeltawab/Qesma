import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { orderStatusEvents, orders, type OrderStatus } from "@/db/schema";
import { getSupportWhatsappEnv } from "@/lib/env";
import {
  isOrderExpired,
  maskEmail,
  maskPhone,
  normalizeEgyptPhone,
} from "@/lib/formatters";
import { trackingTokenSchema } from "./schemas";
import type {
  SubscriberConfirmState,
  TrackedOrderDetailDto,
  TrackedOrderSummaryDto,
} from "./types";

const EXPIRING_SOON_WINDOW_MS = 48 * 60 * 60 * 1000;
const MAX_RELATED_ORDERS = 10;

function normalizeSupportWhatsappDigits(raw: string): string {
  const e164 = normalizeEgyptPhone(raw);
  if (e164) {
    return e164.slice(1);
  }
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) {
    return digits.slice(2);
  }
  return digits;
}

export function getPublicSupportWhatsappNumber(): string {
  const { SUPPORT_WHATSAPP_NUMBER } = getSupportWhatsappEnv();
  return normalizeSupportWhatsappDigits(SUPPORT_WHATSAPP_NUMBER);
}

interface SummaryOrderRow {
  orderCode: string;
  trackingToken: string;
  status: OrderStatus;
  planNameSnapshot: string;
  tierLabelSnapshot: string;
  durationDaysSnapshot: number;
  amountEgp: number;
  customerEmail: string;
  activatedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  plan: {
    slug: string;
    iconKey: string;
    isActive: boolean;
  } | null;
  planTier: {
    tierKey: TrackedOrderSummaryDto["tierKey"];
  } | null;
}

function mapOrderToSummary(
  row: SummaryOrderRow,
  now: Date
): TrackedOrderSummaryDto {
  const expired = isOrderExpired(
    { status: row.status, expiresAt: row.expiresAt },
    now
  );
  const expiringSoon =
    row.status === "active" &&
    !expired &&
    row.expiresAt !== null &&
    row.expiresAt.getTime() - now.getTime() <= EXPIRING_SOON_WINDOW_MS;

  return {
    orderCode: row.orderCode,
    trackingToken: row.trackingToken,
    status: row.status,
    planSlug: row.plan?.slug ?? "",
    planName: row.planNameSnapshot,
    planIconKey: row.plan?.iconKey ?? "sparkles",
    planIsActive: row.plan?.isActive ?? false,
    tierKey: row.planTier?.tierKey ?? null,
    tierLabel: row.tierLabelSnapshot,
    durationDays: row.durationDaysSnapshot,
    amountEgp: row.amountEgp,
    maskedEmail: maskEmail(row.customerEmail),
    activatedAt: row.activatedAt ? row.activatedAt.toISOString() : null,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    isExpired: expired,
    isExpiringSoon: expiringSoon,
  };
}

async function queryTrackedOrderRow(rawToken: string) {
  const parsedToken = trackingTokenSchema.safeParse(rawToken);
  if (!parsedToken.success) {
    return null;
  }

  const db = getDb();
  const row = await db.query.orders.findFirst({
    where: eq(orders.trackingToken, parsedToken.data),
    columns: {
      id: true,
      userId: true,
      orderCode: true,
      trackingToken: true,
      status: true,
      planNameSnapshot: true,
      tierLabelSnapshot: true,
      durationDaysSnapshot: true,
      amountEgp: true,
      paymentMethod: true,
      customerEmail: true,
      customerWhatsappE164: true,
      rejectionReason: true,
      inviteProofStoragePath: true,
      verifiedAt: true,
      inviteSentAt: true,
      activatedAt: true,
      expiresAt: true,
      rejectedAt: true,
      createdAt: true,
      updatedAt: true,
    },
    with: {
      plan: {
        columns: {
          slug: true,
          iconKey: true,
          isActive: true,
        },
      },
      planTier: {
        columns: {
          tierKey: true,
        },
      },
      statusEvents: {
        orderBy: [asc(orderStatusEvents.createdAt)],
        columns: {
          id: true,
          toStatus: true,
          createdAt: true,
        },
      },
    },
  });

  return row ?? null;
}

function mapRowToTrackedDetail(
  row: NonNullable<Awaited<ReturnType<typeof queryTrackedOrderRow>>>
): TrackedOrderDetailDto {
  const now = new Date();
  const summary = mapOrderToSummary(row, now);

  return {
    ...summary,
    paymentMethod: row.paymentMethod,
    maskedPhone: row.customerWhatsappE164
      ? maskPhone(row.customerWhatsappE164)
      : null,
    rejectionReason: row.status === "rejected" ? row.rejectionReason : null,
    hasInviteProof: Boolean(row.inviteProofStoragePath),
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    inviteSentAt: row.inviteSentAt ? row.inviteSentAt.toISOString() : null,
    rejectedAt: row.rejectedAt ? row.rejectedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
    statusEvents: row.statusEvents.map((event) => ({
      id: event.id,
      toStatus: event.toStatus,
      createdAt: event.createdAt.toISOString(),
    })),
  };
}

export async function getTrackedOrderByToken(
  rawToken: string
): Promise<TrackedOrderDetailDto | null> {
  const row = await queryTrackedOrderRow(rawToken);
  if (!row) {
    return null;
  }
  return mapRowToTrackedDetail(row);
}

export async function getTrackedOrderForPage(
  rawToken: string,
  viewer: { id: string; email: string; emailConfirmed: boolean } | null
): Promise<{
  order: TrackedOrderDetailDto;
  confirmState: SubscriberConfirmState;
  confirmableOrderId: string | null;
} | null> {
  const row = await queryTrackedOrderRow(rawToken);
  if (!row) {
    return null;
  }

  let confirmState: SubscriberConfirmState = "none";
  let confirmableOrderId: string | null = null;

  if (row.status === "invite_sent") {
    if (!viewer) {
      confirmState = "needs_login";
    } else {
      const isSubscriber =
        row.userId === viewer.id ||
        (viewer.emailConfirmed &&
          row.customerEmail.trim().toLowerCase() ===
            viewer.email.trim().toLowerCase());

      if (isSubscriber) {
        confirmState = "can_confirm";
        confirmableOrderId = row.id;
      }
    }
  }

  return {
    order: mapRowToTrackedDetail(row),
    confirmState,
    confirmableOrderId,
  };
}

export async function verifyOrderLookup(
  orderCode: string,
  normalizedPhoneE164: string
): Promise<{
  primaryOrder: TrackedOrderSummaryDto;
  relatedOrders: TrackedOrderSummaryDto[];
} | null> {
  const db = getDb();

  const matched = await db.query.orders.findFirst({
    where: and(
      eq(orders.orderCode, orderCode),
      eq(orders.customerWhatsappE164, normalizedPhoneE164)
    ),
    columns: {
      orderCode: true,
      trackingToken: true,
      status: true,
      planNameSnapshot: true,
      tierLabelSnapshot: true,
      durationDaysSnapshot: true,
      amountEgp: true,
      customerEmail: true,
      activatedAt: true,
      expiresAt: true,
      createdAt: true,
    },
    with: {
      plan: {
        columns: {
          slug: true,
          iconKey: true,
          isActive: true,
        },
      },
      planTier: {
        columns: {
          tierKey: true,
        },
      },
    },
  });

  if (!matched) {
    return null;
  }

  const relatedRows = await db.query.orders.findMany({
    where: eq(orders.customerWhatsappE164, normalizedPhoneE164),
    orderBy: [desc(orders.createdAt)],
    limit: MAX_RELATED_ORDERS,
    columns: {
      orderCode: true,
      trackingToken: true,
      status: true,
      planNameSnapshot: true,
      tierLabelSnapshot: true,
      durationDaysSnapshot: true,
      amountEgp: true,
      customerEmail: true,
      activatedAt: true,
      expiresAt: true,
      createdAt: true,
    },
    with: {
      plan: {
        columns: {
          slug: true,
          iconKey: true,
          isActive: true,
        },
      },
      planTier: {
        columns: {
          tierKey: true,
        },
      },
    },
  });

  const now = new Date();
  return {
    primaryOrder: mapOrderToSummary(matched, now),
    relatedOrders: relatedRows.map((row) => mapOrderToSummary(row, now)),
  };
}
