import { z } from "zod";
import { ORDER_STATUSES } from "@/db/schema";

const optionalTrimmedString = (max: number) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((val) => {
      if (typeof val !== "string") return undefined;
      const trimmed = val.trim();
      return trimmed.length > 0 ? trimmed : undefined;
    })
    .refine(
      (val) => val === undefined || val.length <= max,
      `الحد الأقصى للنص هو ${max} حرف.`
    );

const nullableTrimmedString = (max: number) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((val) => {
      if (val === undefined) return undefined;
      if (val === null) return null;
      const trimmed = val.trim();
      return trimmed.length > 0 ? trimmed : null;
    })
    .refine(
      (val) => val === undefined || val === null || val.length <= max,
      `الحد الأقصى للنص هو ${max} حرف.`
    );

const optionalIsoDateString = z
  .union([z.string(), z.null(), z.undefined()])
  .optional()
  .transform((val) => {
    if (typeof val !== "string") return undefined;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  })
  .refine((val) => {
    if (val === undefined) return true;
    const parsed = new Date(val);
    return !Number.isNaN(parsed.getTime());
  }, "تاريخ الانتهاء غير صالح.");

export const adminLoginSchema = z.object({
  password: z.string().min(1, "يرجى إدخال كلمة مرور الأدمن."),
});

export const orderIdSchema = z.string().uuid("معرّف الطلب غير صالح.");

export const transitionOrderStatusSchema = z
  .object({
    orderId: orderIdSchema,
    toStatus: z.enum(ORDER_STATUSES),
    fulfillmentAccountLabel: nullableTrimmedString(120),
    adminNote: nullableTrimmedString(1000),
    rejectionReason: optionalTrimmedString(500),
    eventNote: optionalTrimmedString(500),
    expiresAt: optionalIsoDateString,
  })
  .superRefine((data, ctx) => {
    if (data.toStatus === "rejected" && !data.rejectionReason) {
      ctx.addIssue({
        code: "custom",
        path: ["rejectionReason"],
        message: "يرجى توضيح سبب الرفض.",
      });
    }
  });

export const updateOrderMetadataSchema = z.object({
  orderId: orderIdSchema,
  fulfillmentAccountLabel: nullableTrimmedString(120),
  adminNote: nullableTrimmedString(1000),
  expiresAt: optionalIsoDateString,
});

export const listingIdSchema = z.string().uuid("معرّف العرض غير صالح.");

export const reviewOwnerListingSchema = z
  .object({
    listingId: listingIdSchema,
    decision: z.enum(["approve", "reject", "pause"]),
    rejectionReason: optionalTrimmedString(500),
    adminNote: nullableTrimmedString(500),
  })
  .superRefine((val, ctx) => {
    if (
      val.decision === "reject" &&
      (!val.rejectionReason || val.rejectionReason.length < 3)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["rejectionReason"],
        message: "يرجى كتابة سبب الرفض (3 أحرف على الأقل) ليظهر للمالك.",
      });
    }
  });

export type TransitionOrderStatusInput = z.input<
  typeof transitionOrderStatusSchema
>;
export type UpdateOrderMetadataInput = z.input<
  typeof updateOrderMetadataSchema
>;
export type ReviewOwnerListingInput = z.input<typeof reviewOwnerListingSchema>;
