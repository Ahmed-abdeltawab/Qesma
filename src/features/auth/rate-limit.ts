import "server-only";
import { createHash } from "node:crypto";

const WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 5;
const REGISTER_MAX_ATTEMPTS = 5;
const EMAIL_ACTION_MAX_ATTEMPTS = 3;
const RESET_PASSWORD_MAX_ATTEMPTS = 5;
const MAX_STORE_ENTRIES = 1000;

const loginFailureStore = new Map<string, number[]>();
const registerAttemptStore = new Map<string, number[]>();
const emailActionStore = new Map<string, number[]>();
const resetPasswordStore = new Map<string, number[]>();

function hashIdentifier(value: string): string {
  return createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex")
    .slice(0, 16);
}

function pruneMap(store: Map<string, number[]>, now: number): void {
  if (store.size <= MAX_STORE_ENTRIES) return;
  const windowStart = now - WINDOW_MS;
  for (const [key, timestamps] of store.entries()) {
    const active = timestamps.filter((t) => t > windowStart);
    if (active.length === 0) {
      store.delete(key);
    } else {
      store.set(key, active);
    }
  }
}

function getRecent(
  store: Map<string, number[]>,
  key: string,
  now: number
): number[] {
  pruneMap(store, now);
  const windowStart = now - WINDOW_MS;
  const active = (store.get(key) ?? []).filter((t) => t > windowStart);
  if (active.length === 0) {
    store.delete(key);
  } else {
    store.set(key, active);
  }
  return active;
}

function recordAttempt(
  store: Map<string, number[]>,
  key: string,
  now: number
): void {
  const active = getRecent(store, key, now);
  active.push(now);
  store.set(key, active);
}

function consumeFixedLimit(
  store: Map<string, number[]>,
  keys: string[],
  maxAttempts: number
): boolean {
  const now = Date.now();
  for (const key of keys) {
    const active = getRecent(store, key, now);
    if (active.length >= maxAttempts) {
      return false;
    }
  }
  for (const key of keys) {
    recordAttempt(store, key, now);
  }
  return true;
}

export function checkLoginRateLimit(ip: string, email: string): boolean {
  const now = Date.now();
  const ipKey = `ip:${ip}`;
  const compositeKey = `login:${ip}:${hashIdentifier(email)}`;

  const ipFailures = getRecent(loginFailureStore, ipKey, now);
  if (ipFailures.length >= LOGIN_MAX_FAILURES * 2) {
    return false;
  }

  const pairFailures = getRecent(loginFailureStore, compositeKey, now);
  return pairFailures.length < LOGIN_MAX_FAILURES;
}

export function recordLoginFailure(ip: string, email: string): void {
  const now = Date.now();
  recordAttempt(loginFailureStore, `ip:${ip}`, now);
  recordAttempt(
    loginFailureStore,
    `login:${ip}:${hashIdentifier(email)}`,
    now
  );
}

export function clearLoginFailures(ip: string, email: string): void {
  loginFailureStore.delete(`login:${ip}:${hashIdentifier(email)}`);
}

export function consumeRegisterRateLimit(ip: string): boolean {
  return consumeFixedLimit(
    registerAttemptStore,
    [`register:${ip}`],
    REGISTER_MAX_ATTEMPTS
  );
}

export function consumeEmailActionRateLimit(
  scope: "forgot" | "resend",
  ip: string,
  email: string
): boolean {
  const emailHash = hashIdentifier(email);
  return consumeFixedLimit(
    emailActionStore,
    [`${scope}:ip:${ip}`, `${scope}:email:${emailHash}`],
    EMAIL_ACTION_MAX_ATTEMPTS
  );
}

export function consumeResetPasswordRateLimit(ip: string): boolean {
  return consumeFixedLimit(
    resetPasswordStore,
    [`reset:${ip}`],
    RESET_PASSWORD_MAX_ATTEMPTS
  );
}
