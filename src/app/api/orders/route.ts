import { NextRequest, NextResponse } from "next/server";
import {
  UserAuthError,
  requireAuthenticatedOrderUserId,
} from "@/features/auth/session";
import {
  OrderServiceError,
  checkOrderRateLimit,
  createOrderFromFormData,
} from "@/features/orders/service";
import {
  extractClientRateLimitKey,
  isAllowedRequestOrigin,
} from "@/lib/request-ip";

// 4 MB receipt cap + ~1 MB multipart/form-data overhead
const MAX_MULTIPART_BODY_BYTES = 5 * 1024 * 1024;

function jsonNoStore(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: NextRequest) {
  if (!isAllowedRequestOrigin(request.headers, request.url)) {
    return jsonNoStore(
      {
        error: "طلب غير مصرح به من هذا المصدر.",
        code: "FORBIDDEN_ORIGIN",
      },
      403
    );
  }

  const rawContentLength = request.headers.get("content-length");
  if (rawContentLength) {
    const contentLength = Number.parseInt(rawContentLength, 10);
    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_MULTIPART_BODY_BYTES
    ) {
      return jsonNoStore(
        {
          error: "حجم صورة الإيصال يتجاوز الحد الأقصى المسموح (4 ميجابايت).",
          code: "PAYLOAD_TOO_LARGE",
          fieldErrors: {
            receipt: "حجم الصورة يتجاوز الحد الأقصى المسموح (4 ميجابايت).",
          },
        },
        413
      );
    }
  }

  const rateLimitKey = extractClientRateLimitKey(request.headers);
  if (!checkOrderRateLimit(rateLimitKey)) {
    return jsonNoStore(
      {
        error: "تم إرسال عدة طلبات في وقت قصير. يرجى المحاولة بعد دقائق.",
        code: "RATE_LIMITED",
      },
      429
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonNoStore(
      {
        error: "تعذر قراءة بيانات الطلب. يرجى المحاولة مرة أخرى.",
        code: "INVALID_FORM_DATA",
      },
      400
    );
  }

  try {
    const userId = await requireAuthenticatedOrderUserId();
    const order = await createOrderFromFormData(formData, { userId });
    return jsonNoStore({ order }, 201);
  } catch (err) {
    if (err instanceof UserAuthError) {
      return jsonNoStore(
        {
          error: err.message,
          code: err.code,
        },
        err.status
      );
    }
    if (err instanceof OrderServiceError) {
      return jsonNoStore(
        {
          error: err.message,
          code: err.code,
          ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
          ...(err.currentAmountEgp !== undefined
            ? { currentAmountEgp: err.currentAmountEgp }
            : {}),
        },
        err.status
      );
    }

    console.error("POST /api/orders failed:", err);
    return jsonNoStore(
      {
        error: "حدث خطأ أثناء حفظ الطلب. يرجى المحاولة مرة أخرى.",
        code: "INTERNAL_ERROR",
      },
      500
    );
  }
}
