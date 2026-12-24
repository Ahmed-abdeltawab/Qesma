import "server-only";
import type { User } from "@supabase/supabase-js";
import { and, eq, ne, sql } from "drizzle-orm";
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

function isUniqueEmailViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = "code" in err ? String(err.code) : "";
  const constraint = "constraint" in err ? String(err.constraint) : "";
  return code === "23505" && constraint.includes("email");
}

function deriveFallbackName(user: User, normalizedEmail: string): string {
  const rawName = user.user_metadata?.full_name ?? user.user_metadata?.name;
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

function deriveAvatarUrl(user: User): string | null {
  const rawAvatar =
    user.user_metadata?.avatar_url ?? user.user_metadata?.picture;
  if (typeof rawAvatar !== "string") {
    return null;
  }
  const trimmed = rawAvatar.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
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
    avatarUrl: deriveAvatarUrl(user),
    emailConfirmed: Boolean(user.email_confirmed_at),
  };
}

/**
 * Ensures a verified/authenticated Supabase user has a corresponding
 * `user_profiles` row in PostgreSQL. Avoids unnecessary writes when the
 * profile is already synced, and safely repairs orphaned email collisions
 * for verified users (e.g., deleted & re-registered Supabase Auth users).
 */
export async function ensureUserProfile(user: User): Promise<AuthUser | null> {
  const email = user.email?.trim().toLowerCase();
  if (!email) {
    return null;
  }

  const db = getDb();
  const [existing] = await db
    .select({
      email: userProfiles.email,
      fullName: userProfiles.fullName,
      whatsappE164: userProfiles.whatsappE164,
    })
    .from(userProfiles)
    .where(eq(userProfiles.id, user.id))
    .limit(1);

  const fullName = deriveFallbackName(user, email);
  const whatsappE164 = deriveWhatsappFromMetadata(user);

  if (
    existing &&
    existing.email === email &&
    existing.fullName.trim().length > 0 &&
    (existing.whatsappE164 !== null || whatsappE164 === null)
  ) {
    return mapSupabaseUserToAuthUser(user, existing);
  }

  const performUpsert = async () => {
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

    return upserted ?? null;
  };

  try {
    const upserted = await performUpsert();
    return mapSupabaseUserToAuthUser(user, upserted);
  } catch (err) {
    if (isUniqueEmailViolation(err) && Boolean(user.email_confirmed_at)) {
      const upserted = await db.transaction(async (tx) => {
        await tx
          .delete(userProfiles)
          .where(
            and(eq(userProfiles.email, email), ne(userProfiles.id, user.id))
          );

        const [row] = await tx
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

        return row ?? null;
      });

      return mapSupabaseUserToAuthUser(user, upserted);
    }

    throw err;
  }
}

export async function getVerifiedSupabaseUser(): Promise<User | null> {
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

  return user;
}

export async function getAuthUser(): Promise<AuthUser | null> {
  const user = await getVerifiedSupabaseUser();
  if (!user) {
    return null;
  }

  let profile: { fullName: string; whatsappE164: string | null } | null = null;
  try {
    const db = getDb();
    const [row] = await db
      .select({
        fullName: userProfiles.fullName,
        whatsappE164: userProfiles.whatsappE164,
      })
      .from(userProfiles)
      .where(eq(userProfiles.id, user.id))
      .limit(1);
    profile = row ?? null;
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

export async function requireAuthenticatedUser(): Promise<AuthUser> {
  const user = await getVerifiedSupabaseUser();
  if (!user) {
    throw new UserAuthError();
  }

  const profile = await ensureUserProfile(user);
  if (!profile) {
    throw new UserAuthError();
  }

  return profile;
}

/**
 * Resolves the authenticated subscriber's `user_profiles.id` and ensures the
 * profile row exists so `orders.user_id` FK cannot fail. Throws `UserAuthError`
 * if the caller is not signed in.
 */
export async function requireAuthenticatedOrderUserId(): Promise<string> {
  const profile = await requireAuthenticatedUser();
  return profile.id;
}
