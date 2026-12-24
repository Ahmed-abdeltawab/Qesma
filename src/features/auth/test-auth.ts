import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { resolveTestAccount } from "./test-accounts";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_FAILURES = 10;

const failedAttemptStore = new Map<string, number[]>();

export class TestAuthError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = "TestAuthError";
    this.code = code;
    this.status = status;
  }
}

export function isTestAuthEnabled(): boolean {
  const secret = process.env.TEST_AUTH_SECRET?.trim() ?? "";
  if (secret.length < 32) {
    return false;
  }
  if (
    process.env.VERCEL_ENV === "production" &&
    process.env.TEST_AUTH_ALLOW_VERCEL_PRODUCTION !== "true"
  ) {
    return false;
  }
  return true;
}

export function verifyTestAuthSecret(
  candidate: string | null | undefined
): boolean {
  if (!isTestAuthEnabled() || !candidate) {
    return false;
  }
  const expected = process.env.TEST_AUTH_SECRET?.trim() ?? "";
  const candidateDigest = createHash("sha256").update(candidate).digest();
  const expectedDigest = createHash("sha256").update(expected).digest();
  return timingSafeEqual(candidateDigest, expectedDigest);
}

function pruneFailedAttempts(key: string, now: number): number[] {
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  if (failedAttemptStore.size > 1000) {
    for (const [entryKey, timestamps] of failedAttemptStore.entries()) {
      const active = timestamps.filter((t) => t > windowStart);
      if (active.length === 0) {
        failedAttemptStore.delete(entryKey);
      } else {
        failedAttemptStore.set(entryKey, active);
      }
    }
  }
  return (failedAttemptStore.get(key) ?? []).filter((t) => t > windowStart);
}

export function checkTestAuthRateLimit(key: string): boolean {
  const recent = pruneFailedAttempts(key, Date.now());
  if (recent.length === 0) {
    failedAttemptStore.delete(key);
  } else {
    failedAttemptStore.set(key, recent);
  }
  return recent.length < RATE_LIMIT_MAX_FAILURES;
}

export function recordTestAuthFailure(key: string): void {
  const now = Date.now();
  const recent = pruneFailedAttempts(key, now);
  recent.push(now);
  failedAttemptStore.set(key, recent);
}

export function clearTestAuthFailures(key: string): void {
  failedAttemptStore.delete(key);
}

function isUserNotFoundError(err: {
  code?: string;
  message?: string;
  status?: number;
}): boolean {
  const code = (err.code ?? "").toLowerCase();
  const message = (err.message ?? "").toLowerCase();
  return (
    code === "user_not_found" ||
    err.status === 404 ||
    message.includes("user not found") ||
    message.includes("not found")
  );
}

export async function mintTestAccountTokenHash(
  rawAccount: string
): Promise<{ email: string; hashedToken: string }> {
  const spec = resolveTestAccount(rawAccount);
  if (!spec) {
    throw new TestAuthError(
      "FORBIDDEN_EMAIL",
      403,
      "Only registered test accounts are allowed."
    );
  }

  const { email } = spec;
  const supabaseAdmin = getSupabaseAdmin();

  let linkResult = await supabaseAdmin.auth.admin.generateLink({
    type: "magiclink",
    email,
  });

  if (linkResult.error && isUserNotFoundError(linkResult.error)) {
    const createResult = await supabaseAdmin.auth.admin.createUser({
      email: spec.email,
      email_confirm: true,
      user_metadata: {
        full_name: spec.fullName,
        whatsapp_e164: spec.whatsappE164,
        is_test_account: true,
      },
    });

    if (createResult.error) {
      console.error(
        "test-auth createUser failed:",
        createResult.error.code ?? createResult.error.message
      );
      throw new TestAuthError(
        "PROVISION_FAILED",
        500,
        "Failed to auto-provision test account."
      );
    }

    linkResult = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email,
    });
  }

  if (linkResult.error) {
    console.error(
      "test-auth generateLink failed:",
      linkResult.error.code ?? linkResult.error.message
    );
    throw new TestAuthError(
      "TOKEN_MINT_FAILED",
      500,
      "Failed to generate test login token."
    );
  }

  const hashedToken = linkResult.data?.properties?.hashed_token;
  if (!hashedToken) {
    console.error("test-auth generateLink returned no hashed_token");
    throw new TestAuthError(
      "MISSING_TOKEN_HASH",
      500,
      "Failed to generate test login token."
    );
  }

  return { email, hashedToken };
}
