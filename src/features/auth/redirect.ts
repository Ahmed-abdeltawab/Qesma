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

/**
 * Validates and normalizes an internal redirect target (`next` query param).
 * Prevents open redirects, protocol-relative URLs, auth redirect loops,
 * and cross-boundary redirects into `/admin` or `/api`.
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
    trimmed.includes("\\") ||
    trimmed.includes("\r") ||
    trimmed.includes("\n") ||
    trimmed.includes("\t") ||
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

  if (parsed.origin !== "http://qisma.local") {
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

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
