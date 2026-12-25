import "server-only";
import { and, eq, lt, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  type OrderStatus,
  type OwnerListingStatus,
  orderStatusEvents,
  orders,
  ownerListings,
} from "@/db/schema";
import {
  getAdminOrderDetail,
  getAdminOwnerListingDetail,
} from "./queries";
import {
  type ReviewOwnerListingInput,
  type TransitionOrderStatusInput,
  type UpdateOrderMetadataInput,
  reviewOwnerListingSchema,
  transitionOrderStatusSchema,
  updateOrderMetadataSchema,
} from "./schemas";
import {
  ORDER_STATUS_META,
  canTransitionOrderStatus,
  computeDefaultExpiresAt,
} from "./status-transitions";
import type { AdminOrderDetail, AdminOwnerListingItem } from "./types";

export class AdminServiceError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AdminServiceError";
    this.status = status;
    this.code = code;
  }
}

function defaultTransitionEventNote(toStatus: OrderStatus): string {
  switch (toStatus) {
    case "payment_verified":
      return "تم التحقق من وصول التحويل بواسطة الأدمن";
    case "invite_sent":
      return "تم إرسال الدعوة الرسمية إلى إيميل العميل";
    case "active":
      return "تم تفعيل الاشتراك وتحديد موعد الانتهاء";
    case "rejected":
      return "تم رفض الطلب";
    case "cancelled":
      return "تم إلغاء الطلب بواسطة الأدمن";
    case "pending_review":
      return "تمت إعادة فتح الطلب للمراجعة";
  }
}

export async function transitionAdminOrderStatus(
  rawInput: TransitionOrderStatusInput
): Promise<AdminOrderDetail> {
  const parsed = transitionOrderStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message || "البيانات المدخلة غير صالحة.";
    throw new AdminServiceError(400, "VALIDATION_ERROR", firstMessage);
  }

  const input = parsed.data;
  const db = getDb();
  const now = new Date();

  await db.transaction(async (tx) => {
    const current = await tx.query.orders.findFirst({
      where: eq(orders.id, input.orderId),
    });

    if (!current) {
      throw new AdminServiceError(404, "ORDER_NOT_FOUND", "الطلب غير موجود.");
    }

    if (!canTransitionOrderStatus(current.status, input.toStatus)) {
      throw new AdminServiceError(
        400,
        "INVALID_STATUS_TRANSITION",
        `لا يمكن تغيير حالة الطلب من «${ORDER_STATUS_META[current.status].label}» إلى «${ORDER_STATUS_META[input.toStatus].label}».`
      );
    }

    const updateValues: Partial<typeof orders.$inferInsert> = {
      status: input.toStatus,
      updatedAt: now,
    };

    if (input.fulfillmentAccountLabel !== undefined) {
      updateValues.fulfillmentAccountLabel = input.fulfillmentAccountLabel;
    }
    if (input.adminNote !== undefined) {
      updateValues.adminNote = input.adminNote;
    }

    if (input.toStatus === "payment_verified") {
      updateValues.verifiedAt = current.verifiedAt ?? now;
    } else if (input.toStatus === "invite_sent") {
      updateValues.verifiedAt = current.verifiedAt ?? now;
      updateValues.inviteSentAt = now;
    } else if (input.toStatus === "active") {
      const customExpiresAt = input.expiresAt
        ? new Date(input.expiresAt)
        : null;
      const expiresAt =
        customExpiresAt && !Number.isNaN(customExpiresAt.getTime())
          ? customExpiresAt
          : computeDefaultExpiresAt(now, current.durationDaysSnapshot);

      updateValues.verifiedAt = current.verifiedAt ?? now;
      updateValues.inviteSentAt = current.inviteSentAt ?? now;
      updateValues.activatedAt = now;
      updateValues.expiresAt = expiresAt;
      updateValues.confirmedBy = "admin";
      updateValues.rejectionReason = null;
    } else if (input.toStatus === "rejected") {
      updateValues.rejectedAt = now;
      updateValues.rejectionReason = input.rejectionReason ?? null;
    } else if (input.toStatus === "pending_review") {
      updateValues.rejectionReason = null;
      updateValues.rejectedAt = null;
      updateValues.activatedAt = null;
      updateValues.expiresAt = null;
      updateValues.confirmedBy = null;
    }

    const updated = await tx
      .update(orders)
      .set(updateValues)
      .where(and(eq(orders.id, current.id), eq(orders.status, current.status)))
      .returning({ id: orders.id });

    if (updated.length === 0) {
      throw new AdminServiceError(
        409,
        "ORDER_STATUS_CONFLICT",
        "تغيرت حالة هذا الطلب للتو من نافذة أخرى. يرجى تحديث القائمة والمحاولة مجدداً."
      );
    }

    // Release or re-reserve seat on linked owner listing when order crosses held/unheld boundary
    const wasSeatHeld =
      current.status !== "rejected" && current.status !== "cancelled";
    const willHoldSeat =
      input.toStatus !== "rejected" && input.toStatus !== "cancelled";
    if (current.ownerListingId && wasSeatHeld && !willHoldSeat) {
      await tx
        .update(ownerListings)
        .set({
          occupiedSeats: sql`GREATEST(${ownerListings.occupiedSeats} - 1, 0)`,
          status: sql<OwnerListingStatus>`CASE WHEN ${ownerListings.status} = 'full' AND GREATEST(${ownerListings.occupiedSeats} - 1, 0) < ${ownerListings.totalSeats} THEN 'active' ELSE ${ownerListings.status} END`,
          updatedAt: sql`now()`,
        })
        .where(eq(ownerListings.id, current.ownerListingId));
    } else if (current.ownerListingId && !wasSeatHeld && willHoldSeat) {
      const [reacquired] = await tx
        .update(ownerListings)
        .set({
          occupiedSeats: sql`${ownerListings.occupiedSeats} + 1`,
          status: sql<OwnerListingStatus>`CASE WHEN ${ownerListings.status} = 'active' AND ${ownerListings.occupiedSeats} + 1 >= ${ownerListings.totalSeats} THEN 'full' ELSE ${ownerListings.status} END`,
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(ownerListings.id, current.ownerListingId),
            lt(ownerListings.occupiedSeats, ownerListings.totalSeats)
          )
        )
        .returning({ id: ownerListings.id });

      if (!reacquired) {
        throw new AdminServiceError(
          409,
          "LISTING_FULL_OR_UNAVAILABLE",
          "لا يمكن إعادة فتح الطلب لأن مقاعد مجموعة المالك اكتملت بالفعل أو لم تعد متاحة."
        );
      }
    }

    const eventNote =
      input.eventNote ||
      (input.toStatus === "rejected" && input.rejectionReason
        ? `تم رفض الطلب: ${input.rejectionReason}`
        : defaultTransitionEventNote(input.toStatus));

    await tx.insert(orderStatusEvents).values({
      orderId: current.id,
      fromStatus: current.status,
      toStatus: input.toStatus,
      note: eventNote,
    });
  });

  const detail = await getAdminOrderDetail(input.orderId);
  if (!detail) {
    throw new AdminServiceError(404, "ORDER_NOT_FOUND", "الطلب غير موجود.");
  }
  return detail;
}

export async function updateAdminOrderMetadata(
  rawInput: UpdateOrderMetadataInput
): Promise<AdminOrderDetail> {
  const parsed = updateOrderMetadataSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message || "البيانات المدخلة غير صالحة.";
    throw new AdminServiceError(400, "VALIDATION_ERROR", firstMessage);
  }

  const input = parsed.data;
  const db = getDb();
  const now = new Date();

  const current = await db.query.orders.findFirst({
    where: eq(orders.id, input.orderId),
    columns: { id: true, status: true },
  });

  if (!current) {
    throw new AdminServiceError(404, "ORDER_NOT_FOUND", "الطلب غير موجود.");
  }

  const updateValues: Partial<typeof orders.$inferInsert> = {
    updatedAt: now,
  };

  if (input.fulfillmentAccountLabel !== undefined) {
    updateValues.fulfillmentAccountLabel = input.fulfillmentAccountLabel;
  }
  if (input.adminNote !== undefined) {
    updateValues.adminNote = input.adminNote;
  }
  if (input.expiresAt && current.status === "active") {
    const parsedDate = new Date(input.expiresAt);
    if (!Number.isNaN(parsedDate.getTime())) {
      updateValues.expiresAt = parsedDate;
    }
  }

  await db
    .update(orders)
    .set(updateValues)
    .where(eq(orders.id, current.id));

  const detail = await getAdminOrderDetail(current.id);
  if (!detail) {
    throw new AdminServiceError(404, "ORDER_NOT_FOUND", "الطلب غير موجود.");
  }
  return detail;
}

export async function reviewAdminOwnerListing(
  rawInput: ReviewOwnerListingInput
): Promise<AdminOwnerListingItem> {
  const parsed = reviewOwnerListingSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message || "البيانات المدخلة غير صالحة.";
    throw new AdminServiceError(400, "VALIDATION_ERROR", firstMessage);
  }

  const input = parsed.data;
  const db = getDb();
  const now = new Date();

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: ownerListings.id,
        ownerUserId: ownerListings.ownerUserId,
        planId: ownerListings.planId,
        status: ownerListings.status,
        occupiedSeats: ownerListings.occupiedSeats,
        totalSeats: ownerListings.totalSeats,
        adminNote: ownerListings.adminNote,
      })
      .from(ownerListings)
      .where(eq(ownerListings.id, input.listingId))
      .for("update")
      .limit(1);

    if (!existing) {
      throw new AdminServiceError(404, "LISTING_NOT_FOUND", "العرض غير موجود.");
    }

    const nextAdminNote =
      input.adminNote !== undefined ? input.adminNote : existing.adminNote;

    if (input.decision === "approve") {
      if (existing.status === "rejected") {
        const [conflicting] = await tx
          .select({ id: ownerListings.id })
          .from(ownerListings)
          .where(
            and(
              eq(ownerListings.ownerUserId, existing.ownerUserId),
              eq(ownerListings.planId, existing.planId),
              ne(ownerListings.id, existing.id),
              ne(ownerListings.status, "rejected")
            )
          )
          .limit(1);

        if (conflicting) {
          throw new AdminServiceError(
            409,
            "DUPLICATE_ACTIVE_LISTING",
            "يوجد لدى هذا المالك عرض نشط أو قيد المراجعة بالفعل لنفس الباقة."
          );
        }
      }

      await tx
        .update(ownerListings)
        .set({
          status: sql<OwnerListingStatus>`CASE WHEN ${ownerListings.occupiedSeats} >= ${ownerListings.totalSeats} THEN 'full' ELSE 'active' END`,
          pausedByAdmin: false,
          reviewedAt: now,
          rejectionReason: null,
          rejectedAt: null,
          adminNote: nextAdminNote,
          updatedAt: now,
        })
        .where(eq(ownerListings.id, existing.id));
    } else if (input.decision === "reject") {
      if (existing.occupiedSeats > 0) {
        throw new AdminServiceError(
          409,
          "LISTING_HAS_OCCUPIED_SEATS",
          "لا يمكن رفض مجموعة بها مشتركين نشطين حالياً؛ يمكنك إيقافها مؤقتاً بدلاً من ذلك."
        );
      }

      const [rejected] = await tx
        .update(ownerListings)
        .set({
          status: "rejected",
          pausedByAdmin: false,
          reviewedAt: now,
          rejectedAt: now,
          rejectionReason: input.rejectionReason ?? null,
          adminNote: nextAdminNote,
          updatedAt: now,
        })
        .where(
          and(
            eq(ownerListings.id, existing.id),
            eq(ownerListings.occupiedSeats, 0)
          )
        )
        .returning({ id: ownerListings.id });

      if (!rejected) {
        throw new AdminServiceError(
          409,
          "LISTING_HAS_OCCUPIED_SEATS",
          "لا يمكن رفض مجموعة بها مشتركين نشطين حالياً؛ يمكنك إيقافها مؤقتاً بدلاً من ذلك."
        );
      }
    } else {
      if (existing.status === "rejected") {
        throw new AdminServiceError(
          400,
          "INVALID_STATUS_TRANSITION",
          "لا يمكن إيقاف عرض مرفوض مؤقتاً."
        );
      }

      await tx
        .update(ownerListings)
        .set({
          status: "paused",
          pausedByAdmin: true,
          adminNote: nextAdminNote,
          updatedAt: now,
        })
        .where(eq(ownerListings.id, existing.id));
    }
  });

  const detail = await getAdminOwnerListingDetail(input.listingId);
  if (!detail) {
    throw new AdminServiceError(404, "LISTING_NOT_FOUND", "العرض غير موجود.");
  }
  return detail;
}
