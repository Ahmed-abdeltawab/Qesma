import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import {
  UserAuthError,
  requireAuthenticatedUser,
} from "@/features/auth/session";
import {
  OwnerListingServiceError,
  checkOwnerListingRateLimit,
  createOwnerListingFromFormData,
} from "@/features/owner-listings/service";
import {
  extractClientRateLimitKey,
  isAllowedRequestOrigin,
} from "@/lib/request-ip";

// 4 MB proof image cap + ~1 MB multipart/form-data overhead
const MAX_MULTIPART_BODY_BYTES = 5 * 1024 * 1024;
const USER_RATE_LIMIT_MAX_REQUESTS = 6;
const IP_RATE_LIMIT_MAX_REQUESTS = 20;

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
        "حجم صورة إثبات الاشتراك يتجاوز الحد الأقصى المسموح (4 ميجابايت).",
      code: "PAYLOAD_TOO_LARGE",
      fieldErrors: {
        proof: "حجم الصورة يتجاوز الحد الأقصى المسموح (4 ميجابايت).",
      },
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

export async function POST(request: NextRequest) {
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
    console.error("POST /api/owner-listings auth failed:", err);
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
      `user:${user.id}`,
      USER_RATE_LIMIT_MAX_REQUESTS
    ) ||
    !checkOwnerListingRateLimit(
      `ip:${rateLimitKey}`,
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
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    return jsonNoStore(
      {
        ok: false,
        error: "تعذر قراءة بيانات الطلب. يرجى المحاولة مرة أخرى.",
        code: "INVALID_FORM_DATA",
      },
      400
    );
  }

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

  let formData: FormData;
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

  try {
    const listing = await createOwnerListingFromFormData(user, formData);

    revalidatePath("/account");
    revalidatePath("/admin");

    return jsonNoStore({ ok: true, listing }, 201);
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
    if (err instanceof OwnerListingServiceError) {
      return jsonNoStore(
        {
          ok: false,
          error: err.message,
          ...(err.code ? { code: err.code } : {}),
          ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
        },
        err.status
      );
    }

    console.error("POST /api/owner-listings failed:", err);
    return jsonNoStore(
      {
        ok: false,
        error: "حدث خطأ أثناء إرسال الباقة للمراجعة. يرجى المحاولة مرة أخرى.",
        code: "INTERNAL_ERROR",
      },
      500
    );
  }
}
