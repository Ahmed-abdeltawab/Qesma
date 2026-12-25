import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import {
  UserAuthError,
  requireAuthenticatedUser,
} from "@/features/auth/session";
import {
  OwnerListingServiceError,
  checkOwnerListingRateLimit,
  markOrderInviteSentFromFormData,
} from "@/features/owner-listings/service";
import {
  extractClientRateLimitKey,
  isAllowedRequestOrigin,
} from "@/lib/request-ip";

// 4 MB optional proof image cap + ~1 MB multipart/form-data overhead
const MAX_MULTIPART_BODY_BYTES = 5 * 1024 * 1024;
const USER_RATE_LIMIT_MAX_REQUESTS = 15;
const IP_RATE_LIMIT_MAX_REQUESTS = 30;

function jsonNoStore(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

function payloadTooLargeResponse() {
  return jsonNoStore(
    {
      ok: false,
      error:
        "حجم صورة إثبات الدعوة يتجاوز الحد الأقصى المسموح (4 ميجابايت).",
      code: "PAYLOAD_TOO_LARGE",
    },
    413
  );
}

async function readBoundedBody(
  request: NextRequest,
  maxBytes: number
): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!request.body) {
    return new Uint8Array(new ArrayBuffer(0));
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return null;
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const buffer = new ArrayBuffer(totalBytes);
  const merged = new Uint8Array(buffer);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return merged;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  if (!isAllowedRequestOrigin(request.headers, request.url)) {
    return jsonNoStore(
      {
        ok: false,
        error: "طلب غير مصرح به من هذا المصدر.",
        code: "FORBIDDEN_ORIGIN",
      },
      403
    );
  }

  let user;
  try {
    user = await requireAuthenticatedUser();
  } catch (err) {
    if (err instanceof UserAuthError) {
      return jsonNoStore(
        {
          ok: false,
          error: err.message,
          code: err.code,
        },
        err.status
      );
    }
    console.error(
      "POST /api/owner-listings/orders/[orderId]/mark-invite-sent auth failed:",
      err
    );
    return jsonNoStore(
      {
        ok: false,
        error: "حدث خطأ أثناء التحقق من الحساب. يرجى المحاولة مرة أخرى.",
        code: "INTERNAL_ERROR",
      },
      500
    );
  }

  const rateLimitKey = extractClientRateLimitKey(request.headers);
  if (
    !checkOwnerListingRateLimit(
      `invite-user:${user.id}`,
      USER_RATE_LIMIT_MAX_REQUESTS
    ) ||
    !checkOwnerListingRateLimit(
      `invite-ip:${rateLimitKey}`,
      IP_RATE_LIMIT_MAX_REQUESTS
    )
  ) {
    return jsonNoStore(
      {
        ok: false,
        error: "تم إرسال عدة طلبات في وقت قصير. يرجى المحاولة بعد دقائق.",
        code: "RATE_LIMITED",
      },
      429
    );
  }

  const contentType = request.headers.get("content-type")?.trim() ?? "";
  let formData: FormData;

  if (contentType.toLowerCase().startsWith("multipart/form-data")) {
    const rawContentLength = request.headers.get("content-length");
    if (rawContentLength) {
      const contentLength = Number.parseInt(rawContentLength, 10);
      if (
        Number.isFinite(contentLength) &&
        contentLength > MAX_MULTIPART_BODY_BYTES
      ) {
        return payloadTooLargeResponse();
      }
    }

    let boundedBytes: Uint8Array<ArrayBuffer> | null;
    try {
      boundedBytes = await readBoundedBody(request, MAX_MULTIPART_BODY_BYTES);
    } catch {
      return jsonNoStore(
        {
          ok: false,
          error: "تعذر قراءة بيانات الطلب. يرجى المحاولة مرة أخرى.",
          code: "INVALID_FORM_DATA",
        },
        400
      );
    }

    if (!boundedBytes) {
      return payloadTooLargeResponse();
    }

    try {
      formData = await new Response(boundedBytes, {
        headers: { "content-type": contentType },
      }).formData();
    } catch {
      return jsonNoStore(
        {
          ok: false,
          error: "تعذر قراءة بيانات الطلب. يرجى المحاولة مرة أخرى.",
          code: "INVALID_FORM_DATA",
        },
        400
      );
    }
  } else {
    formData = new FormData();
  }

  const { orderId } = await context.params;

  try {
    const result = await markOrderInviteSentFromFormData(
      user,
      orderId,
      formData
    );

    revalidatePath("/account");
    revalidatePath("/admin");
    revalidatePath(`/track/${result.trackingToken}`);

    return jsonNoStore({ ok: true, order: result.order }, 200);
  } catch (err) {
    if (err instanceof OwnerListingServiceError) {
      return jsonNoStore(
        {
          ok: false,
          error: err.message,
          ...(err.code ? { code: err.code } : {}),
        },
        err.status
      );
    }

    console.error(
      "POST /api/owner-listings/orders/[orderId]/mark-invite-sent failed:",
      err
    );
    return jsonNoStore(
      {
        ok: false,
        error: "تعذر تأكيد إرسال الدعوة حالياً. يرجى المحاولة مرة أخرى.",
        code: "INTERNAL_ERROR",
      },
      500
    );
  }
}
