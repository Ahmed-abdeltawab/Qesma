import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { funnelEvents, orderStatusEvents, orders } from "@/db/schema";
import {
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
import { createOrderFieldsSchema } from "./schemas";
import type { CreatedOrderDto, OrderFieldErrors } from "./types";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const ORDER_CODE_MAX_ATTEMPTS = 3;

const rateLimitStore = new Map<string, number[]>();

export function checkOrderRateLimit(ip: string): boolean {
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

  const recent = (rateLimitStore.get(ip) ?? []).filter((t) => t > windowStart);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitStore.set(ip, recent);
    return false;
  }

  recent.push(now);
  rateLimitStore.set(ip, recent);
  return true;
}

export class OrderServiceError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: OrderFieldErrors;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors?: OrderFieldErrors
  ) {
    super(message);
    this.name = "OrderServiceError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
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

export async function createOrderFromFormData(
  formData: FormData
): Promise<CreatedOrderDto> {
  const rawRenewal = getFormString(formData, "renewalOfOrderId").trim();
  const rawSessionId = getFormString(formData, "sessionId").trim();

  const parsedFields = createOrderFieldsSchema.safeParse({
    planSlug: getFormString(formData, "planSlug"),
    tierKey: getFormString(formData, "tierKey"),
    customerEmail: getFormString(formData, "customerEmail"),
    customerPhone: getFormString(formData, "customerPhone"),
    paymentMethod: getFormString(formData, "paymentMethod"),
    sessionId: rawSessionId.length >= 4 ? rawSessionId : undefined,
    renewalOfOrderId: rawRenewal.length > 0 ? rawRenewal : undefined,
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

  const normalizedPhone = normalizeEgyptPhone(parsedFields.data.customerPhone);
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

  const receiptEntry = formData.get("receipt");
  if (!(receiptEntry instanceof File)) {
    throw new OrderServiceError(
      400,
      "RECEIPT_REQUIRED",
      "يرجى إرفاق صورة إيصال التحويل.",
      { receipt: "يرجى رفع لقطة شاشة إيصال التحويل." }
    );
  }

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
    parsedFields.data.planSlug,
    parsedFields.data.tierKey
  );

  if (!activeSelection) {
    throw new OrderServiceError(
      404,
      "PLAN_OR_TIER_NOT_FOUND",
      "الباقة أو المدة المختارة غير متاحة حالياً."
    );
  }

  const db = getDb();

  let validatedRenewalOrderId: string | null = null;
  if (parsedFields.data.renewalOfOrderId) {
    const existingRenewal = await db.query.orders.findFirst({
      where: eq(orders.id, parsedFields.data.renewalOfOrderId),
      columns: { id: true },
    });
    validatedRenewalOrderId = existingRenewal?.id ?? null;
  }

  await uploadReceiptToStorage(
    preparedReceipt.storagePath,
    preparedReceipt.buffer,
    preparedReceipt.contentType
  );

  try {
    const { plan, tier } = activeSelection;
    const trackingToken = generateTrackingToken();
    const sessionId =
      parsedFields.data.sessionId || `srv_${crypto.randomUUID()}`;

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
          customerWhatsappE164: string;
          createdAt: Date;
        }
      | undefined;

    for (let attempt = 1; attempt <= ORDER_CODE_MAX_ATTEMPTS; attempt += 1) {
      const orderCode = generateOrderCode();
      try {
        createdOrder = await db.transaction(async (tx) => {
          const [inserted] = await tx
            .insert(orders)
            .values({
              orderCode,
              trackingToken,
              planId: plan.id,
              planTierId: tier.id,
              renewalOfOrderId: validatedRenewalOrderId,
              planNameSnapshot: plan.name,
              tierLabelSnapshot: tier.label,
              durationDaysSnapshot: tier.durationDays,
              amountEgp: tier.priceEgp,
              unitCostEgpSnapshot: tier.unitCostEgp,
              customerEmail: parsedFields.data.customerEmail,
              customerWhatsappE164: normalizedPhone,
              paymentMethod: parsedFields.data.paymentMethod,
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
              paymentMethod: parsedFields.data.paymentMethod,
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
