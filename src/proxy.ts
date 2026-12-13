import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "@/features/admin/session-token";

const NO_INDEX_HEADER = "noindex, nofollow";

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const cookieToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const secret = process.env.ADMIN_SESSION_SECRET || "";

  const session =
    cookieToken && secret.length >= 32
      ? await verifyAdminSessionToken(cookieToken, secret)
      : null;

  if (pathname === "/admin/login") {
    if (session) {
      const response = NextResponse.redirect(new URL("/admin", request.url));
      response.headers.set("X-Robots-Tag", NO_INDEX_HEADER);
      return response;
    }
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", NO_INDEX_HEADER);
    return response;
  }

  if (pathname.startsWith("/api/admin")) {
    if (!session) {
      return NextResponse.json(
        {
          error: "غير مصرح بالوصول.",
          code: "UNAUTHORIZED",
        },
        {
          status: 401,
          headers: {
            "X-Robots-Tag": NO_INDEX_HEADER,
          },
        }
      );
    }

    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", NO_INDEX_HEADER);
    return response;
  }

  if (!session) {
    const response = NextResponse.redirect(
      new URL("/admin/login", request.url)
    );
    response.headers.set("X-Robots-Tag", NO_INDEX_HEADER);
    return response;
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", NO_INDEX_HEADER);
  return response;
}
