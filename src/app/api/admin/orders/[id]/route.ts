import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, assertAdminSession } from "@/features/admin/auth";
import { getAdminOrderDetail } from "@/features/admin/queries";
import { orderIdSchema } from "@/features/admin/schemas";

const NO_INDEX_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await assertAdminSession();
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 401, headers: NO_INDEX_HEADERS }
      );
    }
    throw err;
  }

  const { id } = await context.params;
  const parsed = orderIdSchema.safeParse(id);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "معرّف الطلب غير صالح.", code: "INVALID_ORDER_ID" },
      { status: 400, headers: NO_INDEX_HEADERS }
    );
  }

  const order = await getAdminOrderDetail(parsed.data);
  if (!order) {
    return NextResponse.json(
      { error: "الطلب غير موجود.", code: "ORDER_NOT_FOUND" },
      { status: 404, headers: NO_INDEX_HEADERS }
    );
  }

  return NextResponse.json({ order }, { status: 200, headers: NO_INDEX_HEADERS });
}
