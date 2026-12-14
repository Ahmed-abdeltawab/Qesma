export const DEFAULT_AUTH_REDIRECT = "/account";

const DISALLOWED_NEXT_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/auth/",
  "/admin",
  "/api/",
] as const;

const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;

/**
 * Validates and normalizes an internal redirect target (`next` query param).
 * Prevents open redirects (including dot-segment normalization bypasses such
 * as `/.//evil.com`), protocol-relative URLs, auth redirect loops, and
 * cross-boundary redirects into `/admin` or `/api`.
 */
export function sanitizeAuthNextPath(
  raw: string | null | undefined,
  fallback: string = DEFAULT_AUTH_REDIRECT
): string {
  if (!raw || typeof raw !== "string") {
    return fallback;
  }

  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback;
  }

  if (
    CONTROL_CHAR_REGEX.test(trimmed) ||
    trimmed.includes("\\") ||
    trimmed.includes("://")
  ) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, "http://qisma.local");
  } catch {
    return fallback;
  }

  if (
    parsed.origin !== "http://qisma.local" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    !parsed.pathname.startsWith("/") ||
    parsed.pathname.startsWith("//")
  ) {
    return fallback;
  }

  const normalizedPathname = parsed.pathname.toLowerCase();
  for (const prefix of DISALLOWED_NEXT_PREFIXES) {
    if (
      normalizedPathname === prefix ||
      normalizedPathname.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`)
    ) {
      return fallback;
    }
  }

  const result = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  if (result.startsWith("//")) {
    return fallback;
  }

  try {
    const rechecked = new URL(result, "http://qisma.local");
    if (
      rechecked.origin !== "http://qisma.local" ||
      rechecked.pathname.startsWith("//")
    ) {
      return fallback;
    }
  } catch {
    return fallback;
  }

  return result;
}
