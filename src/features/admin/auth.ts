import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminAuthEnv } from "@/lib/env";
import { extractClientRateLimitKey } from "@/lib/request-ip";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  type AdminSessionPayload,
  signAdminSessionToken,
  verifyAdminSessionToken,
} from "./session-token";

const LOGIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_RATE_LIMIT_MAX_FAILURES = 5;

const failedLoginStore = new Map<string, number[]>();

export class AdminAuthError extends Error {
  readonly status = 401;
  readonly code = "UNAUTHORIZED";

  constructor(message = "غير مصرح بالوصول إلى لوحة التحكم.") {
    super(message);
    this.name = "AdminAuthError";
  }
}

export async function getRequestClientIp(): Promise<string> {
  const headerStore = await headers();
  return extractClientRateLimitKey(headerStore);
}

function pruneFailedAttempts(ip: string, now: number): number[] {
  const windowStart = now - LOGIN_RATE_LIMIT_WINDOW_MS;
  if (failedLoginStore.size > 1000) {
    for (const [key, timestamps] of failedLoginStore.entries()) {
      const active = timestamps.filter((t) => t > windowStart);
      if (active.length === 0) {
        failedLoginStore.delete(key);
      } else {
        failedLoginStore.set(key, active);
      }
    }
  }
  return (failedLoginStore.get(ip) ?? []).filter((t) => t > windowStart);
}

export function checkAdminLoginRateLimit(ip: string): boolean {
  const recent = pruneFailedAttempts(ip, Date.now());
  if (recent.length === 0) {
    failedLoginStore.delete(ip);
  } else {
    failedLoginStore.set(ip, recent);
  }
  return recent.length < LOGIN_RATE_LIMIT_MAX_FAILURES;
}

export function recordAdminLoginFailure(ip: string): void {
  const now = Date.now();
  const recent = pruneFailedAttempts(ip, now);
  recent.push(now);
  failedLoginStore.set(ip, recent);
}

export function clearAdminLoginFailures(ip: string): void {
  failedLoginStore.delete(ip);
}

/** Constant-time password check using SHA-256 digests. */
export function verifyAdminPassword(candidate: string): boolean {
  const { ADMIN_PASSWORD } = getAdminAuthEnv();
  const candidateDigest = createHash("sha256").update(candidate).digest();
  const expectedDigest = createHash("sha256").update(ADMIN_PASSWORD).digest();
  return timingSafeEqual(candidateDigest, expectedDigest);
}

export async function createAdminSessionCookie(): Promise<void> {
  const { ADMIN_SESSION_SECRET } = getAdminAuthEnv();
  const token = await signAdminSessionToken(ADMIN_SESSION_SECRET);
  const cookieStore = await cookies();

  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const { ADMIN_SESSION_SECRET } = getAdminAuthEnv();
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token, ADMIN_SESSION_SECRET);
}

export async function requireAdminSession(): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  return session;
}

export async function assertAdminSession(): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    throw new AdminAuthError();
  }
  return session;
}
