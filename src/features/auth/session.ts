import "server-only";
import type { User } from "@supabase/supabase-js";
import { eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { userProfiles } from "@/db/schema";
import { normalizeEgyptPhone } from "@/lib/formatters";
import { sanitizeAuthNextPath } from "./redirect";
import { createSupabaseServerClient } from "./supabase-server";
import type { AuthUser } from "./types";

export class UserAuthError extends Error {
  readonly status = 401;
  readonly code = "UNAUTHORIZED";

  constructor(message = "يرجى تسجيل الدخول للمتابعة.") {
    super(message);
    this.name = "UserAuthError";
  }
}

function deriveFallbackName(user: User, normalizedEmail: string): string {
  const rawName = user.user_metadata?.full_name;
  if (typeof rawName === "string" && rawName.trim().length >= 2) {
    return rawName.trim().slice(0, 80);
  }
  const emailPrefix = normalizedEmail.split("@")[0]?.trim() || "مستخدم قِسمة";
  return emailPrefix.slice(0, 80);
}

function deriveWhatsappFromMetadata(user: User): string | null {
  const rawPhone = user.user_metadata?.whatsapp_e164;
  if (typeof rawPhone !== "string" || !rawPhone.trim()) {
    return null;
  }
  return normalizeEgyptPhone(rawPhone);
}

export function mapSupabaseUserToAuthUser(
  user: User,
  profile?: { fullName: string; whatsappE164: string | null } | null
): AuthUser | null {
  const email = user.email?.trim().toLowerCase();
  if (!email) {
    return null;
  }

  return {
    id: user.id,
    email,
    fullName: profile?.fullName?.trim() || deriveFallbackName(user, email),
    whatsappE164: profile?.whatsappE164 ?? deriveWhatsappFromMetadata(user),
    emailConfirmed: Boolean(user.email_confirmed_at),
  };
}

/**
 * Ensures a verified/authenticated Supabase user has a corresponding
 * `user_profiles` row in PostgreSQL. Safe to call repeatedly.
 */
export async function ensureUserProfile(user: User): Promise<AuthUser | null> {
  const email = user.email?.trim().toLowerCase();
  if (!email) {
    return null;
  }

  const fullName = deriveFallbackName(user, email);
  const whatsappE164 = deriveWhatsappFromMetadata(user);
  const db = getDb();

  const [upserted] = await db
    .insert(userProfiles)
    .values({
      id: user.id,
      email,
      fullName,
      whatsappE164,
    })
    .onConflictDoUpdate({
      target: userProfiles.id,
      set: {
        email,
        fullName: sql`COALESCE(NULLIF(BTRIM(${userProfiles.fullName}), ''), ${fullName})`,
        whatsappE164: sql`COALESCE(${userProfiles.whatsappE164}, ${whatsappE164})`,
        updatedAt: new Date(),
      },
    })
    .returning({
      fullName: userProfiles.fullName,
      whatsappE164: userProfiles.whatsappE164,
    });

  return mapSupabaseUserToAuthUser(user, upserted ?? null);
}

export async function getAuthUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const hasSupabaseCookie = cookieStore
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));

  if (!hasSupabaseCookie) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    return null;
  }

  let profile: { fullName: string; whatsappE164: string | null } | null = null;
  try {
    const db = getDb();
    profile =
      (await db.query.userProfiles.findFirst({
        where: eq(userProfiles.id, user.id),
        columns: {
          fullName: true,
          whatsappE164: true,
        },
      })) ?? null;
  } catch (err) {
    console.error("Failed to load user profile:", err);
  }

  return mapSupabaseUserToAuthUser(user, profile);
}

export async function requireAuthUser(
  nextPath: string = "/account"
): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) {
    const safeNext = sanitizeAuthNextPath(nextPath, "/account");
    redirect(`/login?next=${encodeURIComponent(safeNext)}`);
  }
  return user;
}

export async function assertAuthUser(): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) {
    throw new UserAuthError();
  }
  return user;
}

/**
 * Resolves the authenticated subscriber's `user_profiles.id` if a valid session
 * exists and ensures the profile row exists so `orders.user_id` FK cannot fail.
 * Fails open to `null` so frictionless guest checkout is never blocked.
 */
export async function resolveAuthenticatedOrderUserId(): Promise<
  string | null
> {
  try {
    const cookieStore = await cookies();
    const hasSupabaseCookie = cookieStore
      .getAll()
      .some((cookie) => cookie.name.startsWith("sb-"));

    if (!hasSupabaseCookie) {
      return null;
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user || !user.email) {
      return null;
    }

    const profile = await ensureUserProfile(user);
    return profile?.id ?? null;
  } catch (err) {
    console.error("resolveAuthenticatedOrderUserId failed (continuing as guest):", err);
    return null;
  }
}
