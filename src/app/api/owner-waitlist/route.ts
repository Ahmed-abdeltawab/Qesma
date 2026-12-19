import { NextRequest, NextResponse } from "next/server";
import {
  OwnerWaitlistServiceError,
  createOwnerWaitlistEntry,
  getOwnerWaitlistSuccessMessage,
} from "@/features/owner-waitlist/service";
import {
  extractClientRateLimitKey,
  isAllowedRequestOrigin,
} from "@/lib/request-ip";

const MAX_JSON_BODY_BYTES = 8192;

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
        ok: false,
        code: "FORBIDDEN_ORIGIN",
        error: "طلب غير مصرح به من هذا المصدر.",
      },
      403
    );
  }

  const rawContentLength = request.headers.get("content-length");
  if (rawContentLength) {
    const contentLength = Number.parseInt(rawContentLength, 10);
    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_JSON_BODY_BYTES
    ) {
      return jsonNoStore(
        {
          ok: false,
          code: "PAYLOAD_TOO_LARGE",
          error: "حجم البيانات المرسلة يتجاوز الحد الأقصى المسموح.",
        },
        413
      );
    }
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return jsonNoStore(
      {
        ok: false,
        code: "INVALID_JSON",
        error: "تعذر قراءة بيانات الطلب. يرجى المحاولة مرة أخرى.",
      },
      400
    );
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_JSON_BODY_BYTES) {
    return jsonNoStore(
      {
        ok: false,
        code: "PAYLOAD_TOO_LARGE",
        error: "حجم البيانات المرسلة يتجاوز الحد الأقصى المسموح.",
      },
      413
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return jsonNoStore(
      {
        ok: false,
        code: "INVALID_JSON",
        error: "صيغة البيانات المرسلة غير صالحة.",
      },
      400
    );
  }

  try {
    const clientKey = extractClientRateLimitKey(request.headers);
    const result = await createOwnerWaitlistEntry(body, { clientKey });

    return jsonNoStore(
      {
        ok: true,
        alreadyRegistered: result.alreadyRegistered,
        entry: result.entry,
        message: getOwnerWaitlistSuccessMessage(result.alreadyRegistered),
      },
      result.alreadyRegistered ? 200 : 201
    );
  } catch (err) {
    if (err instanceof OwnerWaitlistServiceError) {
      return jsonNoStore(
        {
          ok: false,
          code: err.code,
          error: err.message,
          ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
        },
        err.status
      );
    }

    console.error("POST /api/owner-waitlist failed:", err);
    return jsonNoStore(
      {
        ok: false,
        code: "INTERNAL_ERROR",
        error: "حدث خطأ أثناء تسجيل بياناتك. يرجى المحاولة مرة أخرى.",
      },
      500
    );
  }
}
