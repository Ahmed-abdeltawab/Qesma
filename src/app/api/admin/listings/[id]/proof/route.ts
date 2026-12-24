import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError } from "@/features/admin/auth";
import { getAdminOwnerListingProof } from "@/features/admin/queries";

const BASE_SECURITY_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const result = await getAdminOwnerListingProof(id);

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, code: result.code },
        { status: result.status, headers: BASE_SECURITY_HEADERS }
      );
    }

    return new NextResponse(result.data, {
      status: 200,
      headers: {
        ...BASE_SECURITY_HEADERS,
        "Content-Type": result.contentType,
        "Content-Disposition": "inline",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 401, headers: BASE_SECURITY_HEADERS }
      );
    }
    throw err;
  }
}
