import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "@/features/admin/session-token";
import {
  DEFAULT_AUTH_REDIRECT,
  sanitizeAuthNextPath,
} from "@/features/auth/redirect";

const NO_INDEX_HEADER = "noindex, nofollow";

const AUTH_GUEST_ONLY_PATHS = new Set([
  "/login",
  "/register",
  "/forgot-password",
]);

function isNoIndexSubscriberPath(pathname: string): boolean {
  return (
    AUTH_GUEST_ONLY_PATHS.has(pathname) ||
    pathname === "/reset-password" ||
    pathname === "/account" ||
    pathname.startsWith("/account/") ||
    pathname === "/share" ||
    pathname.startsWith("/share/")
  );
}

function isProtectedAccountPath(pathname: string): boolean {
  return (
    pathname === "/account" ||
    pathname.startsWith("/account/") ||
    pathname === "/share" ||
    pathname.startsWith("/share/")
  );
}

function getSafeRedirectBase(requestUrl: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Fall back to requestUrl when NEXT_PUBLIC_SITE_URL is malformed
    }
  }
  return requestUrl;
}

function hasPreservedCallbackError(request: NextRequest): boolean {
  const errorParam = request.nextUrl.searchParams.get("error");
  if (!errorParam) return false;
  return (
    (request.nextUrl.pathname === "/login" && errorParam === "invalid_link") ||
    (request.nextUrl.pathname === "/forgot-password" &&
      errorParam === "recovery_expired")
  );
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    "/",
    "/plans",
    "/plans/:path*",
    "/share",
    "/share/:path*",
    "/checkout",
    "/account/:path*",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ],
};

async function handleAdminProxy(request: NextRequest): Promise<NextResponse> {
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

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    return handleAdminProxy(request);
  }

  const shouldSetNoIndex = isNoIndexSubscriberPath(pathname);
  const redirectBase = getSafeRedirectBase(request.url);
  const hasSupabaseCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));

  if (!hasSupabaseCookie) {
    if (isProtectedAccountPath(pathname)) {
      const safeNext = sanitizeAuthNextPath(
        `${pathname}${search}`,
        DEFAULT_AUTH_REDIRECT
      );
      const response = NextResponse.redirect(
        new URL(`/login?next=${encodeURIComponent(safeNext)}`, redirectBase)
      );
      response.headers.set("X-Robots-Tag", NO_INDEX_HEADER);
      return response;
    }

    if (pathname === "/reset-password") {
      const response = NextResponse.redirect(
        new URL("/forgot-password?error=recovery_required", redirectBase)
      );
      response.headers.set("X-Robots-Tag", NO_INDEX_HEADER);
      return response;
    }

    const response = NextResponse.next();
    if (shouldSetNoIndex) {
      response.headers.set("X-Robots-Tag", NO_INDEX_HEADER);
    }
    return response;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  let response = NextResponse.next({
    request,
  });

  let user = null;
  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createServerClient(supabaseUrl, supabaseKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });
            response = NextResponse.next({
              request,
            });
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      });

      const { data } = await supabase.auth.getUser();
      user = data.user;
    } catch (err) {
      console.error("Subscriber proxy getUser failed:", err);
      user = null;
    }
  }

  const redirectWithCookies = (targetUrl: URL) => {
    const redirectResponse = NextResponse.redirect(targetUrl);
    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }
    if (shouldSetNoIndex || isNoIndexSubscriberPath(targetUrl.pathname)) {
      redirectResponse.headers.set("X-Robots-Tag", NO_INDEX_HEADER);
    }
    return redirectResponse;
  };

  if (!user) {
    if (isProtectedAccountPath(pathname)) {
      const safeNext = sanitizeAuthNextPath(
        `${pathname}${search}`,
        DEFAULT_AUTH_REDIRECT
      );
      return redirectWithCookies(
        new URL(`/login?next=${encodeURIComponent(safeNext)}`, redirectBase)
      );
    }

    if (pathname === "/reset-password") {
      return redirectWithCookies(
        new URL("/forgot-password?error=recovery_required", redirectBase)
      );
    }
  } else if (
    AUTH_GUEST_ONLY_PATHS.has(pathname) &&
    !hasPreservedCallbackError(request)
  ) {
    const targetPath =
      pathname === "/login"
        ? sanitizeAuthNextPath(
            request.nextUrl.searchParams.get("next"),
            DEFAULT_AUTH_REDIRECT
          )
        : DEFAULT_AUTH_REDIRECT;
    return redirectWithCookies(new URL(targetPath, redirectBase));
  }

  if (shouldSetNoIndex) {
    response.headers.set("X-Robots-Tag", NO_INDEX_HEADER);
  }
  return response;
}
