import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  funnelEvents,
  orderStatusEvents,
  orders,
  ownerListings,
  plans,
  userProfiles,
} from "@/db/schema";
import type { AuthUser } from "@/features/auth/types";
import { normalizeEgyptPhone } from "@/lib/formatters";
import {
  ImageValidationError,
  deletePrivateImage,
  uploadPrivateImage,
  validateAndPrepareImageUpload,
} from "@/lib/image-storage";
import { OWNER_PROOFS_BUCKET } from "@/lib/supabase-admin";
import {
  createOwnerListingFieldsSchema,
  updateOwnerListingSchema,
} from "./schemas";
import type {
  MyOwnerListing,
  OwnerIncomingOrder,
  OwnerListingFieldErrors,
} from "./types";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 6;
export const MAX_PENDING_LISTINGS_PER_USER = 5;
const rateLimitStore = new Map<string, number[]>();

export function checkOwnerListingRateLimit(
  clientKey: string,
  maxRequests = RATE_LIMIT_MAX_REQUESTS
): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  if (rateLimitStore.size > 1000) {
    for (const [key, timestamps] of rateLimitStore.entries()) {
      const active = timestamps.filter((t) => t > windowStart);
      if (active.length === 0) {
        rateLimitStore.delete(key);
      } else {
        rateLimitStore.set(key, active);
      }
    }
  }

  const recent = (rateLimitStore.get(clientKey) ?? []).filter(
    (t) => t > windowStart
  );
  if (recent.length >= maxRequests) {
    rateLimitStore.set(clientKey, recent);
    return false;
  }

  recent.push(now);
  rateLimitStore.set(clientKey, recent);
  return true;
}

export class OwnerListingServiceError extends Error {
  readonly status: number;
  readonly fieldErrors?: OwnerListingFieldErrors;
  readonly code?: string;

  constructor(
    status: number,
    message: string,
    fieldErrors?: OwnerListingFieldErrors,
    code?: string
  ) {
    super(message);
    this.name = "OwnerListingServiceError";
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.code = code;
  }
}

function isUniqueOwnerPlanListingViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const candidate = err as {
    code?: unknown;
    constraint?: unknown;
    cause?: { code?: unknown; constraint?: unknown };
  };
  const pgCode = candidate.code ?? candidate.cause?.code;
  const constraint = candidate.constraint ?? candidate.cause?.constraint;
  return (
    pgCode === "23505" &&
    String(constraint ?? "").includes(
      "owner_listings_one_open_per_owner_plan_uq"
    )
  );
}

function getFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createOwnerListingFromFormData(
  user: AuthUser,
  formData: FormData
): Promise<MyOwnerListing> {
  const rawFields = {
    planSlug: getFormString(formData, "planSlug"),
    totalSeats: getFormString(formData, "totalSeats"),
    whatsapp: getFormString(formData, "whatsapp"),
    notes: getFormString(formData, "notes"),
  };

  const parsed = createOwnerListingFieldsSchema.safeParse(rawFields);
  const fieldErrors: OwnerListingFieldErrors = {};

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        typeof key === "string" &&
        (key === "planSlug" ||
          key === "totalSeats" ||
          key === "whatsapp" ||
          key === "notes") &&
        !fieldErrors[key]
      ) {
        fieldErrors[key] = issue.message;
      }
    }
  }

  const proofEntry = formData.get("proof");
  const proofFile = proofEntry instanceof File ? proofEntry : null;
  if (!proofFile || proofFile.size <= 0) {
    fieldErrors.proof = "يرجى رفع صورة إثبات الاشتراك.";
  }

  if (Object.keys(fieldErrors).length > 0 || !parsed.success || !proofFile) {
    throw new OwnerListingServiceError(
      400,
      "راجع البيانات المدخلة.",
      fieldErrors
    );
  }

  const whatsappE164 = normalizeEgyptPhone(parsed.data.whatsapp);
  if (!whatsappE164) {
    throw new OwnerListingServiceError(400, "رقم الموبايل غير صالح.", {
      whatsapp: "أدخل رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015.",
    });
  }

  const db = getDb();
  const [plan] = await db
    .select({
      id: plans.id,
      slug: plans.slug,
      name: plans.name,
      iconKey: plans.iconKey,
      category: plans.category,
      maxShareableSeats: plans.maxShareableSeats,
      ownerPayoutPerSeatEgp: plans.ownerPayoutPerSeatEgp,
    })
    .from(plans)
    .where(and(eq(plans.slug, parsed.data.planSlug), eq(plans.isActive, true)))
    .limit(1);

  if (!plan) {
    throw new OwnerListingServiceError(404, "الباقة المختارة غير متاحة.", {
      planSlug: "اختر باقة متاحة.",
    });
  }

  if (parsed.data.totalSeats > plan.maxShareableSeats) {
    throw new OwnerListingServiceError(
      400,
      `الحد الأقصى لهذه الباقة هو ${plan.maxShareableSeats} مقاعد.`,
      {
        totalSeats: `الحد الأقصى المتاح: ${plan.maxShareableSeats} مقاعد.`,
      }
    );
  }

  const [existingForPlan] = await db
    .select({
      id: ownerListings.id,
      status: ownerListings.status,
    })
    .from(ownerListings)
    .where(
      and(
        eq(ownerListings.ownerUserId, user.id),
        eq(ownerListings.planId, plan.id),
        ne(ownerListings.status, "rejected")
      )
    )
    .limit(1);

  if (existingForPlan) {
    if (existingForPlan.status === "pending_review") {
      throw new OwnerListingServiceError(
        409,
        `لديك طلب قيد المراجعة بالفعل لباقة ${plan.name}. يمكنك متابعته من حسابك.`,
        undefined,
        "DUPLICATE_PLAN_LISTING"
      );
    }

    throw new OwnerListingServiceError(
      409,
      `لديك مجموعة ${plan.name} مفعّلة بالفعل. يمكنك تعديل عدد المقاعد (حتى ${plan.maxShareableSeats} مقاعد) مباشرة من حسابك.`,
      undefined,
      "DUPLICATE_PLAN_LISTING"
    );
  }

  let prepared;
  try {
    prepared = await validateAndPrepareImageUpload(proofFile, {
      keyPrefix: `owner-proofs/${user.id}`,
      emptyMessage: "ملف صورة إثبات الاشتراك فارغ. يرجى اختيار صورة صالحة.",
      tooLargeMessage:
        "حجم صورة إثبات الاشتراك يتجاوز الحد الأقصى (4 ميجابايت).",
    });
  } catch (err) {
    if (err instanceof ImageValidationError) {
      throw new OwnerListingServiceError(err.status, err.message, {
        proof: err.message,
      });
    }
    throw err;
  }

  const [pendingCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(ownerListings)
    .where(
      and(
        eq(ownerListings.ownerUserId, user.id),
        eq(ownerListings.status, "pending_review")
      )
    );

  if ((pendingCountRow?.count ?? 0) >= MAX_PENDING_LISTINGS_PER_USER) {
    throw new OwnerListingServiceError(
      429,
      "لديك بالفعل 5 عروض قيد المراجعة حالياً. يرجى انتظار مراجعة الإدارة قبل إضافة عروض جديدة."
    );
  }

  await uploadPrivateImage(OWNER_PROOFS_BUCKET, prepared);

  try {
    return await db.transaction(async (tx) => {
      const displayName = user.fullName.trim() || "عضو قِسمة";
      const cleanNotes =
        parsed.data.notes && parsed.data.notes.trim().length > 0
          ? parsed.data.notes.trim()
          : null;

      const [inserted] = await tx
        .insert(ownerListings)
        .values({
          ownerUserId: user.id,
          planId: plan.id,
          ownerDisplayName: displayName,
          totalSeats: parsed.data.totalSeats,
          occupiedSeats: 0,
          payoutMethod: null,
          payoutAccount: null,
          whatsappE164,
          proofStoragePath: prepared.storagePath,
          notes: cleanNotes,
          status: "pending_review",
        })
        .returning();

      if (!user.whatsappE164) {
        await tx
          .update(userProfiles)
          .set({ whatsappE164, updatedAt: sql`now()` })
          .where(eq(userProfiles.id, user.id));
      }

      await tx.insert(funnelEvents).values({
        eventType: "owner_listing_created",
        planSlug: plan.slug,
        tierKey: "monthly",
        orderId: null,
        sessionId: `user_${user.id}`,
        metadata: {
          totalSeats: parsed.data.totalSeats,
          hasProof: true,
        },
      });

      return {
        id: inserted.id,
        planId: plan.id,
        planSlug: plan.slug,
        planName: plan.name,
        planIconKey: plan.iconKey,
        planCategory: plan.category,
        maxShareableSeats: plan.maxShareableSeats,
        ownerPayoutPerSeatEgp: plan.ownerPayoutPerSeatEgp,
        totalSeats: inserted.totalSeats,
        occupiedSeats: inserted.occupiedSeats,
        availableSeats: Math.max(
          0,
          inserted.totalSeats - inserted.occupiedSeats
        ),
        payoutMethod: inserted.payoutMethod,
        payoutAccount: inserted.payoutAccount,
        whatsappE164: inserted.whatsappE164,
        notes: inserted.notes,
        status: inserted.status,
        pausedByAdmin: inserted.pausedByAdmin,
        hasProof: Boolean(inserted.proofStoragePath),
        rejectionReason: inserted.rejectionReason,
        reviewedAt: inserted.reviewedAt
          ? inserted.reviewedAt.toISOString()
          : null,
        createdAt: inserted.createdAt.toISOString(),
      };
    });
  } catch (err) {
    await deletePrivateImage(OWNER_PROOFS_BUCKET, prepared.storagePath);
    if (isUniqueOwnerPlanListingViolation(err)) {
      throw new OwnerListingServiceError(
        409,
        `لديك مجموعة ${plan.name} مسجلة بالفعل. يمكنك إدارتها وتعديل المقاعد من حسابك.`,
        undefined,
        "DUPLICATE_PLAN_LISTING"
      );
    }
    throw err;
  }
}

export async function updateOwnerListing(
  userId: string,
  rawInput: unknown
): Promise<MyOwnerListing> {
  const parsed = updateOwnerListingSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new OwnerListingServiceError(
      400,
      parsed.error.issues[0]?.message || "البيانات غير صالحة."
    );
  }

  const db = getDb();

  return db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(ownerListings)
      .where(
        and(
          eq(ownerListings.id, parsed.data.listingId),
          eq(ownerListings.ownerUserId, userId)
        )
      )
      .for("update")
      .limit(1);

    if (!row) {
      throw new OwnerListingServiceError(404, "العرض غير موجود.");
    }

    if (row.status === "pending_review") {
      throw new OwnerListingServiceError(
        400,
        "هذا العرض قيد المراجعة من الإدارة ولا يمكن تعديله حالياً."
      );
    }

    if (row.status === "rejected") {
      throw new OwnerListingServiceError(
        400,
        "تم رفض هذا العرض. يمكنك تقديم طلب جديد من صفحة شارك باقتك."
      );
    }

    if (row.status === "paused" && row.pausedByAdmin) {
      throw new OwnerListingServiceError(
        403,
        "تم إيقاف هذا العرض مؤقتاً من قِبل الإدارة ولا يمكن تعديله أو إعادة تفعيله إلا عبر الدعم."
      );
    }

    const [plan] = await tx
      .select({
        slug: plans.slug,
        name: plans.name,
        iconKey: plans.iconKey,
        category: plans.category,
        maxShareableSeats: plans.maxShareableSeats,
        ownerPayoutPerSeatEgp: plans.ownerPayoutPerSeatEgp,
      })
      .from(plans)
      .where(eq(plans.id, row.planId))
      .limit(1);

    if (!plan) {
      throw new OwnerListingServiceError(
        404,
        "الباقة المرتبطة بالعرض غير موجودة."
      );
    }

    const minSeats = Math.max(1, row.occupiedSeats);
    const nextTotalSeats =
      parsed.data.totalSeats !== undefined
        ? Math.min(
            plan.maxShareableSeats,
            Math.max(minSeats, parsed.data.totalSeats)
          )
        : row.totalSeats;

    let nextStatus = row.status;
    if (parsed.data.status === "paused") {
      nextStatus = "paused";
    } else if (parsed.data.status === "active") {
      nextStatus = row.occupiedSeats >= nextTotalSeats ? "full" : "active";
    } else if (row.status !== "paused") {
      nextStatus = row.occupiedSeats >= nextTotalSeats ? "full" : "active";
    }

    const [updated] = await tx
      .update(ownerListings)
      .set({
        totalSeats: nextTotalSeats,
        status: nextStatus,
        updatedAt: sql`now()`,
      })
      .where(eq(ownerListings.id, row.id))
      .returning();

    return {
      id: updated.id,
      planId: updated.planId,
      planSlug: plan.slug,
      planName: plan.name,
      planIconKey: plan.iconKey,
      planCategory: plan.category,
      maxShareableSeats: plan.maxShareableSeats,
      ownerPayoutPerSeatEgp: plan.ownerPayoutPerSeatEgp,
      totalSeats: updated.totalSeats,
      occupiedSeats: updated.occupiedSeats,
      availableSeats: Math.max(0, updated.totalSeats - updated.occupiedSeats),
      payoutMethod: updated.payoutMethod,
      payoutAccount: updated.payoutAccount,
      whatsappE164: updated.whatsappE164,
      notes: updated.notes,
      status: updated.status,
      pausedByAdmin: updated.pausedByAdmin,
      hasProof: Boolean(updated.proofStoragePath),
      rejectionReason: updated.rejectionReason,
      reviewedAt: updated.reviewedAt
        ? updated.reviewedAt.toISOString()
        : null,
      createdAt: updated.createdAt.toISOString(),
    };
  });
}

const orderIdSchema = z.string().uuid();

export async function markOrderInviteSentFromFormData(
  user: AuthUser,
  orderId: string,
  formData: FormData
): Promise<{ order: OwnerIncomingOrder; trackingToken: string }> {
  const parsedId = orderIdSchema.safeParse(orderId);
  if (!parsedId.success) {
    throw new OwnerListingServiceError(
      400,
      "معرّف الطلب غير صالح.",
      undefined,
      "INVALID_ORDER_ID"
    );
  }

  const db = getDb();

  // Pre-verify ownership & status before uploading any optional proof image
  const [precheck] = await db
    .select({
      id: orders.id,
      status: orders.status,
      ownerUserId: ownerListings.ownerUserId,
    })
    .from(orders)
    .innerJoin(ownerListings, eq(orders.ownerListingId, ownerListings.id))
    .where(eq(orders.id, parsedId.data))
    .limit(1);

  if (!precheck || precheck.ownerUserId !== user.id) {
    throw new OwnerListingServiceError(
      403,
      "غير مصرح لك بتنفيذ هذا الإجراء على هذا الطلب.",
      undefined,
      "FORBIDDEN"
    );
  }

  if (precheck.status !== "payment_verified") {
    throw new OwnerListingServiceError(
      409,
      "تم تحديث حالة هذا الطلب بالفعل أو لم يتم تأكيد الدفع بعد.",
      undefined,
      "ORDER_STATUS_CONFLICT"
    );
  }

  const proofEntry = formData.get("proof");
  const proofFile =
    proofEntry instanceof File && proofEntry.size > 0 ? proofEntry : null;

  let prepared = null;
  if (proofFile) {
    try {
      prepared = await validateAndPrepareImageUpload(proofFile, {
        keyPrefix: `invite-proofs/${user.id}`,
        emptyMessage: "ملف صورة إثبات الدعوة فارغ. يرجى اختيار صورة صالحة.",
        tooLargeMessage:
          "حجم صورة إثبات الدعوة يتجاوز الحد الأقصى (4 ميجابايت).",
      });
    } catch (err) {
      if (err instanceof ImageValidationError) {
        throw new OwnerListingServiceError(
          err.status,
          err.message,
          { proof: err.message },
          "INVALID_PROOF"
        );
      }
      throw err;
    }
    await uploadPrivateImage(OWNER_PROOFS_BUCKET, prepared);
  }

  try {
    return await db.transaction(async (tx) => {
      const [orderRow] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, parsedId.data))
        .for("update")
        .limit(1);

      if (!orderRow || !orderRow.ownerListingId) {
        throw new OwnerListingServiceError(
          404,
          "الطلب غير موجود.",
          undefined,
          "ORDER_NOT_FOUND"
        );
      }

      const [listing] = await tx
        .select({
          id: ownerListings.id,
          ownerUserId: ownerListings.ownerUserId,
        })
        .from(ownerListings)
        .where(eq(ownerListings.id, orderRow.ownerListingId))
        .limit(1);

      if (!listing || listing.ownerUserId !== user.id) {
        throw new OwnerListingServiceError(
          403,
          "غير مصرح لك بتنفيذ هذا الإجراء على هذا الطلب.",
          undefined,
          "FORBIDDEN"
        );
      }

      if (orderRow.status !== "payment_verified") {
        throw new OwnerListingServiceError(
          409,
          "تم تحديث حالة هذا الطلب بالفعل.",
          undefined,
          "ORDER_STATUS_CONFLICT"
        );
      }

      const [plan] = await tx
        .select({
          slug: plans.slug,
          iconKey: plans.iconKey,
          ownerPayoutPerSeatEgp: plans.ownerPayoutPerSeatEgp,
        })
        .from(plans)
        .where(eq(plans.id, orderRow.planId))
        .limit(1);

      const now = new Date();
      const ownerResponseMinutes = orderRow.verifiedAt
        ? Math.max(
            0,
            Math.round((now.getTime() - orderRow.verifiedAt.getTime()) / 60_000)
          )
        : null;

      const updatedRows = await tx
        .update(orders)
        .set({
          status: "invite_sent",
          inviteSentAt: now,
          inviteProofStoragePath: prepared?.storagePath ?? null,
          ownerResponseMinutes,
          updatedAt: now,
        })
        .where(
          and(
            eq(orders.id, orderRow.id),
            eq(orders.status, "payment_verified")
          )
        )
        .returning({ id: orders.id });

      if (updatedRows.length === 0) {
        throw new OwnerListingServiceError(
          409,
          "تم تحديث حالة هذا الطلب بالفعل.",
          undefined,
          "ORDER_STATUS_CONFLICT"
        );
      }

      await tx.insert(orderStatusEvents).values({
        orderId: orderRow.id,
        fromStatus: "payment_verified",
        toStatus: "invite_sent",
        note: prepared
          ? "تم إرسال الدعوة الرسمية بواسطة المالك (مع صورة إثبات)"
          : "تم إرسال الدعوة الرسمية بواسطة المالك",
      });

      return {
        trackingToken: orderRow.trackingToken,
        order: {
          id: orderRow.id,
          orderCode: orderRow.orderCode,
          ownerListingId: orderRow.ownerListingId,
          planName: orderRow.planNameSnapshot,
          planSlug: plan?.slug ?? "",
          planIconKey: plan?.iconKey ?? "default",
          status: "invite_sent",
          subscriberEmail: orderRow.customerEmail,
          ownerPayoutEgp: plan?.ownerPayoutPerSeatEgp ?? 0,
          hasInviteProof: Boolean(prepared?.storagePath),
          verifiedAt: orderRow.verifiedAt
            ? orderRow.verifiedAt.toISOString()
            : null,
          inviteSentAt: now.toISOString(),
          activatedAt: null,
          expiresAt: null,
          createdAt: orderRow.createdAt.toISOString(),
        },
      };
    });
  } catch (err) {
    if (prepared) {
      await deletePrivateImage(OWNER_PROOFS_BUCKET, prepared.storagePath);
    }
    throw err;
  }
}
