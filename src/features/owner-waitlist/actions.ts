"use server";

import { headers } from "next/headers";
import {
  extractClientRateLimitKey,
  isAllowedRequestOrigin,
} from "@/lib/request-ip";
import {
  OwnerWaitlistServiceError,
  createOwnerWaitlistEntry,
  getOwnerWaitlistSuccessMessage,
} from "./service";
import type { OwnerWaitlistSubmitResult } from "./types";

export async function submitOwnerWaitlistAction(input: {
  serviceName: string;
  availableSeats: number;
  whatsapp: string;
  notes?: string;
  sessionId?: string;
  website?: string;
}): Promise<OwnerWaitlistSubmitResult> {
  try {
    const requestHeaders = await headers();
    if (!isAllowedRequestOrigin(requestHeaders)) {
      return {
        ok: false,
        code: "FORBIDDEN_ORIGIN",
        error: "طلب غير مصرح به من هذا المصدر.",
      };
    }

    const clientKey = extractClientRateLimitKey(requestHeaders);
    const result = await createOwnerWaitlistEntry(input, { clientKey });

    return {
      ok: true,
      alreadyRegistered: result.alreadyRegistered,
      entry: result.entry,
      message: getOwnerWaitlistSuccessMessage(result.alreadyRegistered),
    };
  } catch (err) {
    if (err instanceof OwnerWaitlistServiceError) {
      return {
        ok: false,
        code: err.code,
        error: err.message,
        ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
      };
    }

    console.error("submitOwnerWaitlistAction failed:", err);
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      error: "حدث خطأ أثناء تسجيل بياناتك. يرجى المحاولة مرة أخرى.",
    };
  }
}
