import "server-only";
import { and, eq, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  funnelEvents,
  orderStatusEvents,
  orders,
  ownerListings,
} from "@/db/schema";
import type { AuthUser } from "@/features/auth/types";
import {
  computeSubscriptionExpiresAt,
  formatEgp,
  generateOrderCode,
  generateTrackingToken,
  normalizeEgyptPhone,
} from "@/lib/formatters";
import { getActivePlanAndTierForOrder } from "./queries";
import {
  ReceiptValidationError,
  deleteReceiptFromStorage,
  uploadReceiptToStorage,
  validateAndPrepareReceipt,
} from "./receipt-storage";
import {
  createOrderFieldsSchema,
  type CreateOrderFieldsInput,
} from "./schemas";
import { getServiceRestrictionsForPlan } from "./service-restrictions";
import type { CreatedOrderDto, OrderFieldErrors } from "./types";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000;
const ORDER_CODE_MAX_ATTEMPTS = 3;

const rateLimitStore = new Map<string, number[]>();
const idempotencyStore = new Map<
  string,
  { expiresAt: number; promise: Promise<CreatedOrderDto> }
>();

export function checkOrderRateLimit(clientKey: string): boolean {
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
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitStore.set(clientKey, recent);
    return false;
  }

  recent.push(now);
  rateLimitStore.set(clientKey, recent);
  return true;
}

function pruneIdempotencyStore(now: number): void {
  if (idempotencyStore.size <= 1000) return;
  for (const [key, entry] of idempotencyStore.entries()) {
    if (entry.expiresAt <= now) {
      idempotencyStore.delete(key);
    }
  }
}

export class OrderServiceError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: OrderFieldErrors;
  readonly currentAmountEgp?: number;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors?: OrderFieldErrors,
    currentAmountEgp?: number
  ) {
    super(message);
    this.name = "OrderServiceError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.currentAmountEgp = currentAmountEgp;
  }
}

function getFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function isUniqueOrderCodeViolation(err: unknown): boolean {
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
    (!constraint || String(constraint).includes("order_code"))
  );
}

async function executeCreateOrder(
  fields: CreateOrderFieldsInput,
  normalizedPhone: string | null,
  receiptEntry: File,
  userId: string
): Promise<CreatedOrderDto> {
  let preparedReceipt;
  try {
    preparedReceipt = await validateAndPrepareReceipt(receiptEntry);
  } catch (err) {
    if (err instanceof ReceiptValidationError) {
      throw new OrderServiceError(
        err.status,
        err.status === 413 ? "RECEIPT_TOO_LARGE" : "INVALID_RECEIPT",
        err.message,
        { receipt: err.message }
      );
    }
    throw err;
  }

  const activeSelection = await getActivePlanAndTierForOrder(
    fields.planSlug,
    fields.tierKey
  );

  if (!activeSelection) {
    throw new OrderServiceError(
      404,
      "PLAN_OR_TIER_NOT_FOUND",
      "الباقة أو المدة المختارة غير متاحة حالياً."
    );
  }

  if (
    fields.expectedAmountEgp !== undefined &&
    fields.expectedAmountEgp !== activeSelection.tier.priceEgp
  ) {
    throw new OrderServiceError(
      409,
      "PRICE_MISMATCH",
      `تم تحديث سعر هذه الباقة إلى ${formatEgp(activeSelection.tier.priceEgp)} ج.م. يرجى مراجعة المبلغ الجديد قبل إتمام التحويل.`,
      undefined,
      activeSelection.tier.priceEgp
    );
  }

  const db = getDb();

  await uploadReceiptToStorage(
    preparedReceipt.storagePath,
    preparedReceipt.buffer,
    preparedReceipt.contentType
  );

  try {
    const { plan, tier } = activeSelection;
    const trackingToken = generateTrackingToken();
    const sessionId = fields.sessionId || `srv_${crypto.randomUUID()}`;

    let createdOrder:
      | {
          id: string;
          orderCode: string;
          trackingToken: string;
          status: CreatedOrderDto["status"];
          planNameSnapshot: string;
          tierLabelSnapshot: string;
          durationDaysSnapshot: number;
          amountEgp: number;
          paymentMethod: CreatedOrderDto["paymentMethod"];
          customerEmail: string;
          customerWhatsappE164: string | null;
          createdAt: Date;
        }
      | undefined;

    for (let attempt = 1; attempt <= ORDER_CODE_MAX_ATTEMPTS; attempt += 1) {
      const orderCode = generateOrderCode();
      try {
        createdOrder = await db.transaction(async (tx) => {
          const [reserved] = await tx
            .update(ownerListings)
            .set({
              occupiedSeats: sql`${ownerListings.occupiedSeats} + 1`,
              status: sql`CASE WHEN ${ownerListings.occupiedSeats} + 1 >= ${ownerListings.totalSeats} THEN 'full' ELSE 'active' END`,
              updatedAt: sql`now()`,
            })
            .where(
              and(
                eq(ownerListings.id, fields.ownerListingId),
                eq(ownerListings.planId, plan.id),
                eq(ownerListings.status, "active"),
                lt(ownerListings.occupiedSeats, ownerListings.totalSeats)
              )
            )
            .returning({
              id: ownerListings.id,
              ownerUserId: ownerListings.ownerUserId,
            });

          if (!reserved) {
            throw new OrderServiceError(
              409,
              "LISTING_FULL_OR_UNAVAILABLE",
              "عذراً، المقاعد في هذه المجموعة اكتملت للتو أو لم تعد متاحة. يرجى اختيار مجموعة أخرى."
            );
          }

          if (reserved.ownerUserId === userId) {
            throw new OrderServiceError(
              400,
              "SELF_BOOKING_NOT_ALLOWED",
              "لا يمكنك حجز مقعد في مجموعتك الخاصة."
            );
          }

          const resolvedListingId = reserved.id;

          const [inserted] = await tx
            .insert(orders)
            .values({
              orderCode,
              trackingToken,
              userId,
              ownerListingId: resolvedListingId,
              planId: plan.id,
              planTierId: tier.id,
              renewalOfOrderId: null,
              planNameSnapshot: plan.name,
              tierLabelSnapshot: tier.label,
              durationDaysSnapshot: tier.durationDays,
              amountEgp: tier.priceEgp,
              unitCostEgpSnapshot: tier.unitCostEgp,
              customerEmail: fields.customerEmail,
              customerWhatsappE164: normalizedPhone,
              paymentMethod: fields.paymentMethod,
              receiptStoragePath: preparedReceipt.storagePath,
              status: "pending_review",
            })
            .returning({
              id: orders.id,
              orderCode: orders.orderCode,
              trackingToken: orders.trackingToken,
              status: orders.status,
              planNameSnapshot: orders.planNameSnapshot,
              tierLabelSnapshot: orders.tierLabelSnapshot,
              durationDaysSnapshot: orders.durationDaysSnapshot,
              amountEgp: orders.amountEgp,
              paymentMethod: orders.paymentMethod,
              customerEmail: orders.customerEmail,
              customerWhatsappE164: orders.customerWhatsappE164,
              createdAt: orders.createdAt,
            });

          await tx.insert(orderStatusEvents).values({
            orderId: inserted.id,
            fromStatus: null,
            toStatus: "pending_review",
            note: "تم استلام الطلب وإيصال التحويل من العميل",
          });

          await tx.insert(funnelEvents).values({
            eventType: "receipt_uploaded",
            planSlug: plan.slug,
            tierKey: tier.tierKey,
            orderId: inserted.id,
            sessionId,
            metadata: {
              paymentMethod: fields.paymentMethod,
              amountEgp: tier.priceEgp,
            },
          });

          return inserted;
        });
        break;
      } catch (txErr) {
        if (
          isUniqueOrderCodeViolation(txErr) &&
          attempt < ORDER_CODE_MAX_ATTEMPTS
        ) {
          continue;
        }
        throw txErr;
      }
    }

    if (!createdOrder) {
      throw new Error("Order creation failed after retry attempts");
    }

    return {
      orderCode: createdOrder.orderCode,
      trackingToken: createdOrder.trackingToken,
      status: createdOrder.status,
      planSlug: plan.slug,
      planName: createdOrder.planNameSnapshot,
      tierKey: tier.tierKey,
      tierLabel: createdOrder.tierLabelSnapshot,
      durationDays: createdOrder.durationDaysSnapshot,
      amountEgp: createdOrder.amountEgp,
      paymentMethod: createdOrder.paymentMethod,
      customerEmail: createdOrder.customerEmail,
      customerWhatsappE164: createdOrder.customerWhatsappE164,
      createdAt: createdOrder.createdAt.toISOString(),
    };
  } catch (err) {
    await deleteReceiptFromStorage(preparedReceipt.storagePath);
    throw err;
  }
}

export interface CreateOrderOptions {
  userId: string;
}

export async function createOrderFromFormData(
  formData: FormData,
  options: CreateOrderOptions
): Promise<CreatedOrderDto> {
  const rawSessionId = getFormString(formData, "sessionId").trim();
  const rawExpectedAmount = getFormString(formData, "expectedAmountEgp").trim();
  const rawOwnerListingId = getFormString(formData, "ownerListingId").trim();
  const rawIdempotencyKey = getFormString(formData, "idempotencyKey").trim();
  const rawCustomerPhone = getFormString(formData, "customerPhone").trim();

  const parsedFields = createOrderFieldsSchema.safeParse({
    planSlug: getFormString(formData, "planSlug"),
    tierKey: getFormString(formData, "tierKey"),
    customerEmail: getFormString(formData, "customerEmail"),
    customerPhone: rawCustomerPhone.length > 0 ? rawCustomerPhone : undefined,
    paymentMethod: getFormString(formData, "paymentMethod"),
    expectedAmountEgp:
      rawExpectedAmount.length > 0 ? rawExpectedAmount : undefined,
    ownerListingId: rawOwnerListingId,
    idempotencyKey:
      rawIdempotencyKey.length >= 8 ? rawIdempotencyKey : undefined,
    sessionId: rawSessionId.length >= 4 ? rawSessionId : undefined,
  });

  if (!parsedFields.success) {
    const fieldErrors: OrderFieldErrors = {};
    for (const issue of parsedFields.error.issues) {
      const pathKey = issue.path[0];
      if (
        typeof pathKey === "string" &&
        (pathKey === "planSlug" ||
          pathKey === "tierKey" ||
          pathKey === "customerEmail" ||
          pathKey === "customerPhone" ||
          pathKey === "paymentMethod") &&
        !fieldErrors[pathKey]
      ) {
        fieldErrors[pathKey] = issue.message;
      }
    }

    throw new OrderServiceError(
      400,
      "VALIDATION_ERROR",
      "يرجى التأكد من صحة البيانات المدخلة.",
      fieldErrors
    );
  }

  const restrictions = getServiceRestrictionsForPlan(parsedFields.data.planSlug);
  if (
    restrictions?.requireAcknowledgement &&
    getFormString(formData, "restrictionsAccepted") !== "true"
  ) {
    throw new OrderServiceError(
      400,
      "RESTRICTIONS_NOT_ACCEPTED",
      "يرجى الإقرار بشروط الخدمة قبل إتمام الطلب.",
      {
        restrictionsAccepted: "يرجى التأكيد أن حسابك يستوفي شروط الخدمة.",
      }
    );
  }

  let normalizedPhone: string | null = null;
  if (parsedFields.data.customerPhone) {
    normalizedPhone = normalizeEgyptPhone(parsedFields.data.customerPhone);
    if (!normalizedPhone) {
      throw new OrderServiceError(
        400,
        "VALIDATION_ERROR",
        "يرجى إدخال رقم واتساب مصري صحيح.",
        {
          customerPhone:
            "أدخل رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015 (أو +20).",
        }
      );
    }
  }

  const receiptEntry = formData.get("receipt");
  if (!(receiptEntry instanceof File)) {
    throw new OrderServiceError(
      400,
      "RECEIPT_REQUIRED",
      "يرجى إرفاق صورة إيصال التحويل.",
      { receipt: "يرجى رفع لقطة شاشة إيصال التحويل." }
    );
  }

  const idempotencyKey = parsedFields.data.idempotencyKey;
  const userId = options.userId;
  if (!idempotencyKey) {
    return executeCreateOrder(
      parsedFields.data,
      normalizedPhone,
      receiptEntry,
      userId
    );
  }

  const now = Date.now();
  pruneIdempotencyStore(now);

  const compositeKey = `${parsedFields.data.sessionId || "anon"}:${idempotencyKey}`;
  const existing = idempotencyStore.get(compositeKey);
  if (existing && existing.expiresAt > now) {
    return existing.promise;
  }

  const creationPromise = executeCreateOrder(
    parsedFields.data,
    normalizedPhone,
    receiptEntry,
    userId
  ).catch((err) => {
    idempotencyStore.delete(compositeKey);
    throw err;
  });

  idempotencyStore.set(compositeKey, {
    expiresAt: now + IDEMPOTENCY_TTL_MS,
    promise: creationPromise,
  });

  return creationPromise;
}

const confirmOrderIdSchema = z.string().uuid();

export interface ConfirmOrderInviteReceiptOutput {
  orderId: string;
  trackingToken: string;
  status: "active";
  activatedAt: string;
  expiresAt: string;
}

export async function confirmOrderInviteReceipt(
  user: AuthUser,
  orderId: string
): Promise<ConfirmOrderInviteReceiptOutput> {
  const parsedId = confirmOrderIdSchema.safeParse(orderId);
  if (!parsedId.success) {
    throw new OrderServiceError(
      400,
      "INVALID_ORDER_ID",
      "معرّف الطلب غير صالح."
    );
  }

  const db = getDb();

  return db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, parsedId.data))
      .for("update")
      .limit(1);

    if (!row) {
      throw new OrderServiceError(404, "ORDER_NOT_FOUND", "الطلب غير موجود.");
    }

    const isSubscriber =
      row.userId === user.id ||
      (user.emailConfirmed &&
        row.customerEmail.trim().toLowerCase() ===
          user.email.trim().toLowerCase());

    if (!isSubscriber) {
      throw new OrderServiceError(
        403,
        "FORBIDDEN",
        "لا يمكنك تأكيد استلام الدعوة لطلب لا يخص حسابك."
      );
    }

    if (row.status === "active") {
      throw new OrderServiceError(
        409,
        "ALREADY_ACTIVE",
        "تم تفعيل هذا الاشتراك بالفعل."
      );
    }

    if (row.status !== "invite_sent") {
      throw new OrderServiceError(
        400,
        "INVALID_STATUS",
        "لا يمكن تأكيد استلام الدعوة قبل أن يرسلها المالك."
      );
    }

    const now = new Date();
    const expiresAt = computeSubscriptionExpiresAt(
      now,
      row.durationDaysSnapshot
    );

    const updatedRows = await tx
      .update(orders)
      .set({
        status: "active",
        activatedAt: now,
        expiresAt,
        confirmedBy: "subscriber",
        updatedAt: now,
      })
      .where(and(eq(orders.id, row.id), eq(orders.status, "invite_sent")))
      .returning({ id: orders.id });

    if (updatedRows.length === 0) {
      throw new OrderServiceError(
        409,
        "ORDER_STATUS_CONFLICT",
        "تم تحديث حالة هذا الطلب بالفعل."
      );
    }

    await tx.insert(orderStatusEvents).values({
      orderId: row.id,
      fromStatus: "invite_sent",
      toStatus: "active",
      note: "أكّد المشترك استلام الدعوة الرسمية وبدأ ضمان الـ 30 يوماً",
    });

    return {
      orderId: row.id,
      trackingToken: row.trackingToken,
      status: "active",
      activatedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };
  });
}
