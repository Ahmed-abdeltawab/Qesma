import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_AUTH_REDIRECT,
  sanitizeAuthNextPath,
} from "@/features/auth/redirect";
import { ensureUserProfile } from "@/features/auth/session";
import { getSiteUrl, getSupabasePublicEnv } from "@/lib/env";

interface PendingCookie {
  name: string;
  value: string;
  options: CookieOptions;
}

function getSafeRedirectOrigin(requestUrl: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Fall back to getSiteUrl / requestUrl below
    }
  }
  try {
    return new URL(getSiteUrl()).origin;
  } catch {
    return requestUrl;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code")?.trim();
  const rawNext = searchParams.get("next")?.trim();
  const authErrorParam = searchParams.get("error")?.trim();

  const safeNext = sanitizeAuthNextPath(rawNext, DEFAULT_AUTH_REDIRECT);
  const redirectBase = getSafeRedirectOrigin(request.url);

  if (authErrorParam) {
    const errorKey =
      authErrorParam === "access_denied" ? "oauth_cancelled" : "oauth_failed";
    const response = NextResponse.redirect(
      new URL(`/login?error=${errorKey}`, redirectBase)
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  if (!code) {
    const response = NextResponse.redirect(
      new URL("/login?error=oauth_failed", redirectBase)
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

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

  const redirectWithCookies = (targetPath: string) => {
    const response = NextResponse.redirect(new URL(targetPath, redirectBase));
    response.headers.set("Cache-Control", "no-store");
    for (const { name, value, options } of pendingCookies) {
      response.cookies.set(name, value, options);
    }
    return response;
  };

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return redirectWithCookies("/login?error=oauth_failed");
  }

  try {
    await ensureUserProfile(data.user);
  } catch (err) {
    console.error("Failed to sync user profile in auth callback:", err);
  }

  return redirectWithCookies(safeNext);
}
