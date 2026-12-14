import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_AUTH_REDIRECT,
  sanitizeAuthNextPath,
} from "@/features/auth/redirect";
import { ensureUserProfile } from "@/features/auth/session";
import { getSiteUrl, getSupabasePublicEnv } from "@/lib/env";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "recovery",
  "email",
  "magiclink",
  "email_change",
]);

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
  const tokenHash = searchParams.get("token_hash")?.trim();
  const rawType = searchParams.get("type")?.trim();
  const rawNext = searchParams.get("next")?.trim();
  const authErrorParam = searchParams.get("error")?.trim();

  const isRecoveryFlow =
    rawType === "recovery" || rawNext === "/reset-password";
  const safeNext = isRecoveryFlow
    ? "/reset-password"
    : sanitizeAuthNextPath(rawNext, DEFAULT_AUTH_REDIRECT);

  const errorRedirectPath = isRecoveryFlow
    ? "/forgot-password?error=recovery_expired"
    : "/login?error=invalid_link";

  const redirectBase = getSafeRedirectOrigin(request.url);

  if (authErrorParam) {
    const response = NextResponse.redirect(
      new URL(errorRedirectPath, redirectBase)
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

  let verifiedUser = null;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      return redirectWithCookies(errorRedirectPath);
    }
    verifiedUser = data.user;
  } else if (
    tokenHash &&
    rawType &&
    ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)
  ) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: rawType as EmailOtpType,
    });
    if (error || !data.user) {
      return redirectWithCookies(errorRedirectPath);
    }
    verifiedUser = data.user;
  } else {
    return redirectWithCookies(errorRedirectPath);
  }

  if (!isRecoveryFlow) {
    try {
      await ensureUserProfile(verifiedUser);
    } catch (err) {
      console.error("Failed to sync user profile in auth callback:", err);
    }
  }

  return redirectWithCookies(safeNext);
}
