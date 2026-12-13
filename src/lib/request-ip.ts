import "server-only";
import { createHash } from "node:crypto";
import { getSiteUrl } from "@/lib/env";

function extractRightmostHeaderValue(raw: string | null): string | null {
  if (!raw) return null;
  const parts = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : null;
}

/**
 * Extracts a client rate-limiting key while preferring trusted edge/proxy
 * headers over client-spoofable leftmost X-Forwarded-For entries.
 */
export function extractClientRateLimitKey(headersList: Headers): string {
  const trustedHeaders = [
    "x-vercel-forwarded-for",
    "cf-connecting-ip",
    "x-real-ip",
  ] as const;

  for (const headerName of trustedHeaders) {
    const candidate = extractRightmostHeaderValue(headersList.get(headerName));
    if (candidate) {
      return `ip:${candidate}`;
    }
  }

  const forwardedHop = extractRightmostHeaderValue(
    headersList.get("x-forwarded-for")
  );
  if (forwardedHop) {
    return `ip:${forwardedHop}`;
  }

  const userAgent = headersList.get("user-agent")?.trim() ?? "";
  const acceptLanguage = headersList.get("accept-language")?.trim() ?? "";
  if (!userAgent && !acceptLanguage) {
    return "anon:local";
  }

  const fingerprint = createHash("sha256")
    .update(`${userAgent}|${acceptLanguage}`)
    .digest("hex")
    .slice(0, 16);

  return `anon:${fingerprint}`;
}

export function isAllowedRequestOrigin(
  headersList: Headers,
  requestUrl?: string
): boolean {
  const originHeader = headersList.get("origin")?.trim();
  if (!originHeader) {
    return true;
  }

  let originUrl: URL;
  try {
    originUrl = new URL(originHeader);
  } catch {
    return false;
  }

  const allowedOrigins = new Set<string>();

  try {
    allowedOrigins.add(new URL(getSiteUrl()).origin);
  } catch {
    // Ignore malformed NEXT_PUBLIC_SITE_URL fallback
  }

  if (requestUrl) {
    try {
      allowedOrigins.add(new URL(requestUrl).origin);
    } catch {
      // Ignore malformed request URL
    }
  }

  const hostHeader =
    extractRightmostHeaderValue(headersList.get("x-forwarded-host")) ??
    extractRightmostHeaderValue(headersList.get("host"));

  if (hostHeader) {
    const protoHeader = extractRightmostHeaderValue(
      headersList.get("x-forwarded-proto")
    );
    const fallbackProto =
      hostHeader.startsWith("localhost") ||
      hostHeader.startsWith("127.0.0.1") ||
      hostHeader.startsWith("[::1]")
        ? "http"
        : "https";
    const proto = protoHeader || fallbackProto;

    try {
      allowedOrigins.add(new URL(`${proto}://${hostHeader}`).origin);
    } catch {
      // Ignore malformed host header
    }
  }

  return allowedOrigins.has(originUrl.origin);
}
