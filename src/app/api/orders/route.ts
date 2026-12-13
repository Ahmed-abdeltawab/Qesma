import { NextRequest, NextResponse } from "next/server";
import {
  OrderServiceError,
  checkOrderRateLimit,
  createOrderFromFormData,
} from "@/features/orders/service";

function extractClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export async function POST(request: NextRequest) {
  const ip = extractClientIp(request);
  if (!checkOrderRateLimit(ip)) {
    return NextResponse.json(
      {
        error: "تم إرسال عدة طلبات في وقت قصير. يرجى المحاولة بعد دقائق.",
        code: "RATE_LIMITED",
      },
      { status: 429 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {
        error: "تعذر قراءة بيانات الطلب. يرجى المحاولة مرة أخرى.",
        code: "INVALID_FORM_DATA",
      },
      { status: 400 }
    );
  }

  try {
    const order = await createOrderFromFormData(formData);
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    if (err instanceof OrderServiceError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
        },
        { status: err.status }
      );
    }

    console.error("POST /api/orders failed:", err);
    return NextResponse.json(
      {
        error: "حدث خطأ أثناء حفظ الطلب. يرجى المحاولة مرة أخرى.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}
