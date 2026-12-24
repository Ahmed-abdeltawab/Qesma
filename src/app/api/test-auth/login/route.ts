import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  DEFAULT_AUTH_REDIRECT,
  sanitizeAuthNextPath,
} from "@/features/auth/redirect";
import { ensureUserProfile } from "@/features/auth/session";
import {
  TestAuthError,
  checkTestAuthRateLimit,
  clearTestAuthFailures,
  isTestAuthEnabled,
  mintTestAccountTokenHash,
  recordTestAuthFailure,
  verifyTestAuthSecret,
} from "@/features/auth/test-auth";
import { getSupabasePublicEnv } from "@/lib/env";
import { extractClientRateLimitKey } from "@/lib/request-ip";

interface PendingCookie {
  name: string;
  value: string;
  options: CookieOptions;
}

const SECURITY_HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
} as const;

const postBodySchema = z.object({
  account: z.string().trim().min(1),
  next: z.string().optional(),
});

function applySecurityHeaders(response: NextResponse): NextResponse {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }
  return response;
}

function jsonWithHeaders(body: unknown, status: number): NextResponse {
  return applySecurityHeaders(NextResponse.json(body, { status }));
}

function extractBearerToken(headerValue: string | null): string | null {
  if (!headerValue) return null;
  const match = headerValue.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

async function establishTestSession(request: NextRequest, rawAccount: string) {
  const { hashedToken } = await mintTestAccountTokenHash(rawAccount);

  const pendingCookies: PendingCookie[] = [];
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY } =
    getSupabasePublicEnv();

  const supabase = createServerClient(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            pendingCookies.push({ name, value, options });
          });
        },
      },
    }
  );

  const { data, error } = await supabase.auth.verifyOtp({
    token_hash: hashedToken,
    type: "magiclink",
  });

  if (error || !data.user) {
    console.error(
      "test-auth verifyOtp failed:",
      error?.code ?? error?.message ?? "missing_user"
    );
    throw new TestAuthError(
      "SESSION_VERIFY_FAILED",
      500,
      "Failed to verify test session token."
    );
  }

  const profile = await ensureUserProfile(data.user);
  if (!profile) {
    throw new TestAuthError(
      "PROFILE_SYNC_FAILED",
      500,
      "Failed to sync test user profile."
    );
  }

  return { user: profile, pendingCookies };
}

export async function GET(request: NextRequest) {
  if (!isTestAuthEnabled()) {
    return jsonWithHeaders({ error: "Not found" }, 404);
  }

  const rateLimitKey = extractClientRateLimitKey(request.headers);
  if (!checkTestAuthRateLimit(rateLimitKey)) {
    return jsonWithHeaders(
      { error: "Too many failed attempts. Please try again later." },
      429
    );
  }

  const secret =
    request.headers.get("x-test-auth-secret") ??
    request.nextUrl.searchParams.get("secret");

  if (!verifyTestAuthSecret(secret)) {
    recordTestAuthFailure(rateLimitKey);
    return jsonWithHeaders({ error: "Unauthorized" }, 401);
  }

  clearTestAuthFailures(rateLimitKey);

  const account =
    request.nextUrl.searchParams.get("account") ??
    request.nextUrl.searchParams.get("email") ??
    "";

  if (!account.trim()) {
    return jsonWithHeaders({ error: "Missing account parameter." }, 400);
  }

  const safeNext = sanitizeAuthNextPath(
    request.nextUrl.searchParams.get("next"),
    DEFAULT_AUTH_REDIRECT
  );

  try {
    const { pendingCookies } = await establishTestSession(request, account);
    const response = NextResponse.redirect(new URL(safeNext, request.url));
    applySecurityHeaders(response);
    for (const { name, value, options } of pendingCookies) {
      response.cookies.set(name, value, options);
    }
    return response;
  } catch (err) {
    if (err instanceof TestAuthError) {
      return jsonWithHeaders({ error: err.message, code: err.code }, err.status);
    }
    console.error("test-auth GET unexpected error:", err);
    return jsonWithHeaders({ error: "Internal server error." }, 500);
  }
}

export async function POST(request: NextRequest) {
  if (!isTestAuthEnabled()) {
    return jsonWithHeaders({ error: "Not found" }, 404);
  }

  const rateLimitKey = extractClientRateLimitKey(request.headers);
  if (!checkTestAuthRateLimit(rateLimitKey)) {
    return jsonWithHeaders(
      { error: "Too many failed attempts. Please try again later." },
      429
    );
  }

  const secret =
    request.headers.get("x-test-auth-secret") ??
    extractBearerToken(request.headers.get("authorization"));

  if (!verifyTestAuthSecret(secret)) {
    recordTestAuthFailure(rateLimitKey);
    return jsonWithHeaders({ error: "Unauthorized" }, 401);
  }

  clearTestAuthFailures(rateLimitKey);

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonWithHeaders({ error: "Invalid JSON body." }, 400);
  }

  const parsed = postBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonWithHeaders(
      { error: "Invalid request payload.", issues: parsed.error.flatten() },
      400
    );
  }

  const safeNext = sanitizeAuthNextPath(parsed.data.next, DEFAULT_AUTH_REDIRECT);

  try {
    const { user, pendingCookies } = await establishTestSession(
      request,
      parsed.data.account
    );
    const response = jsonWithHeaders(
      {
        ok: true,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
        },
        redirectTo: safeNext,
      },
      200
    );
    for (const { name, value, options } of pendingCookies) {
      response.cookies.set(name, value, options);
    }
    return response;
  } catch (err) {
    if (err instanceof TestAuthError) {
      return jsonWithHeaders({ error: err.message, code: err.code }, err.status);
    }
    console.error("test-auth POST unexpected error:", err);
    return jsonWithHeaders({ error: "Internal server error." }, 500);
  }
}
