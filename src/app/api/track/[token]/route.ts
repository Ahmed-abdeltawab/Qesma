import { NextRequest, NextResponse } from "next/server";
import { getTrackedOrderByToken } from "@/features/tracking/queries";
import { trackingTokenSchema } from "@/features/tracking/schemas";
import { extractClientRateLimitKey } from "@/lib/request-ip";

const REFRESH_RATE_WINDOW_MS = 10 * 60 * 1000;
const REFRESH_RATE_MAX_REQUESTS = 60;

const refreshRateStore = new Map<string, number[]>();

function checkRefreshRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const windowStart = now - REFRESH_RATE_WINDOW_MS;

  if (refreshRateStore.size > 1000) {
    for (const [key, timestamps] of refreshRateStore.entries()) {
      const active = timestamps.filter((t) => t > windowStart);
      if (active.length === 0) {
        refreshRateStore.delete(key);
      } else {
        refreshRateStore.set(key, active);
      }
    }
  }

  const recent = (refreshRateStore.get(clientKey) ?? []).filter(
    (t) => t > windowStart
  );
  if (recent.length >= REFRESH_RATE_MAX_REQUESTS) {
    refreshRateStore.set(clientKey, recent);
    return false;
  }

  recent.push(now);
  refreshRateStore.set(clientKey, recent);
  return true;
}

function jsonTrackingResponse(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const rateLimitKey = extractClientRateLimitKey(request.headers);
  if (!checkRefreshRateLimit(rateLimitKey)) {
    return jsonTrackingResponse(
      {
        error: "تم إرسال عدة طلبات تحديث في وقت قصير. يرجى الانتظار قليلاً.",
        code: "RATE_LIMITED",
      },
      429
    );
  }

  const { token } = await context.params;
  const parsed = trackingTokenSchema.safeParse(token);
  if (!parsed.success) {
    return jsonTrackingResponse(
      {
        error: "رابط التتبع غير صالح.",
        code: "INVALID_TOKEN",
      },
      400
    );
  }

  try {
    const order = await getTrackedOrderByToken(parsed.data);
    if (!order) {
      return jsonTrackingResponse(
        {
          error: "لم يتم العثور على الطلب.",
          code: "ORDER_NOT_FOUND",
        },
        404
      );
    }

    return jsonTrackingResponse({ order }, 200);
  } catch (err) {
    console.error("GET /api/track/[token] failed:", err);
    return jsonTrackingResponse(
      {
        error: "تعذر تحديث حالة الطلب حالياً. يرجى المحاولة مرة أخرى.",
        code: "INTERNAL_ERROR",
      },
      500
    );
  }
}
