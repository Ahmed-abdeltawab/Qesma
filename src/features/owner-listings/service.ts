import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { funnelEvents, ownerListings, plans, userProfiles } from "@/db/schema";
import type { AuthUser } from "@/features/auth/types";
import { normalizeEgyptPhone } from "@/lib/formatters";
import {
  createOwnerListingSchema,
  updateOwnerListingSchema,
} from "./schemas";
import type { MyOwnerListing, OwnerListingFieldErrors } from "./types";

export class OwnerListingServiceError extends Error {
  readonly status: number;
  readonly fieldErrors?: OwnerListingFieldErrors;

  constructor(
    status: number,
    message: string,
    fieldErrors?: OwnerListingFieldErrors
  ) {
    super(message);
    this.name = "OwnerListingServiceError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export async function createOwnerListing(
  user: AuthUser,
  rawInput: unknown
): Promise<MyOwnerListing> {
  const parsed = createOwnerListingSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: OwnerListingFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        typeof key === "string" &&
        (key === "planSlug" ||
          key === "totalSeats" ||
          key === "payoutMethod" ||
          key === "payoutAccount" ||
          key === "whatsapp" ||
          key === "notes") &&
        !fieldErrors[key]
      ) {
        fieldErrors[key] = issue.message;
      }
    }
    throw new OwnerListingServiceError(
      400,
      "راجع البيانات المدخلة.",
      fieldErrors
    );
  }

  const whatsappE164 = normalizeEgyptPhone(parsed.data.whatsapp);
  if (!whatsappE164) {
    throw new OwnerListingServiceError(400, "رقم الواتساب غير صالح.", {
      whatsapp: "أدخل رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015.",
    });
  }

  const db = getDb();

  return db.transaction(async (tx) => {
    const [plan] = await tx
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
      .where(
        and(eq(plans.slug, parsed.data.planSlug), eq(plans.isActive, true))
      )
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
        payoutMethod: parsed.data.payoutMethod,
        payoutAccount: parsed.data.payoutAccount.trim(),
        whatsappE164,
        notes: cleanNotes,
        status: "active",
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
        payoutMethod: parsed.data.payoutMethod,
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
      availableSeats: Math.max(0, inserted.totalSeats - inserted.occupiedSeats),
      payoutMethod: inserted.payoutMethod,
      payoutAccount: inserted.payoutAccount,
      whatsappE164: inserted.whatsappE164,
      notes: inserted.notes,
      status: inserted.status,
      createdAt: inserted.createdAt.toISOString(),
    };
  });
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
    if (row.status === "pending_review") {
      if (parsed.data.status === "active") {
        throw new OwnerListingServiceError(
          400,
          "هذا العرض قيد المراجعة من الإدارة حالياً ولا يمكن تفعيله يدوياً."
        );
      }
      if (parsed.data.status === "paused") {
        nextStatus = "paused";
      }
    } else if (parsed.data.status === "paused") {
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
      createdAt: updated.createdAt.toISOString(),
    };
  });
}
