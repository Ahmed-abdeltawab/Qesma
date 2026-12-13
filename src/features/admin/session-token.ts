export const ADMIN_SESSION_COOKIE = "qisma_admin_session";
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface AdminSessionPayload {
  sub: "admin";
  iat: number;
  exp: number;
  v: 1;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");
  }

  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) {
    return null;
  }

  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const paddingLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(paddingLength);

  try {
    if (typeof Buffer !== "undefined") {
      return new Uint8Array(Buffer.from(padded, "base64"));
    }

    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/** Signs a compact stateless admin session token using HMAC-SHA256. */
export async function signAdminSessionToken(
  secret: string,
  nowSeconds?: number
): Promise<string> {
  const issuedAt = nowSeconds ?? Math.floor(Date.now() / 1000);
  const payload: AdminSessionPayload = {
    sub: "admin",
    iat: issuedAt,
    exp: issuedAt + ADMIN_SESSION_MAX_AGE_SECONDS,
    v: 1,
  };

  const payloadBytes = textEncoder.encode(JSON.stringify(payload));
  const payloadB64 = bytesToBase64Url(payloadBytes);

  const key = await importHmacKey(secret);
  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    textEncoder.encode(payloadB64)
  );
  const signatureB64 = bytesToBase64Url(new Uint8Array(signatureBuffer));

  return `${payloadB64}.${signatureB64}`;
}

/** Verifies signature and expiration of an admin session cookie value. */
export async function verifyAdminSessionToken(
  token: string | undefined | null,
  secret: string,
  nowSeconds?: number
): Promise<AdminSessionPayload | null> {
  if (!token || !secret || secret.length < 32) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [payloadB64, signatureB64] = parts;
  if (!payloadB64 || !signatureB64) {
    return null;
  }

  const signatureBytes = base64UrlToBytes(signatureB64);
  const payloadBytes = base64UrlToBytes(payloadB64);
  if (!signatureBytes || !payloadBytes) {
    return null;
  }

  try {
    const key = await importHmacKey(secret);
    const sigCopy = new Uint8Array(signatureBytes.byteLength);
    sigCopy.set(signatureBytes);

    const isValidSignature = await crypto.subtle.verify(
      "HMAC",
      key,
      sigCopy,
      textEncoder.encode(payloadB64)
    );
    if (!isValidSignature) {
      return null;
    }

    const parsed = JSON.parse(
      textDecoder.decode(payloadBytes)
    ) as Partial<AdminSessionPayload>;

    const effectiveNow = nowSeconds ?? Math.floor(Date.now() / 1000);

    if (
      parsed.sub !== "admin" ||
      parsed.v !== 1 ||
      typeof parsed.iat !== "number" ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= effectiveNow
    ) {
      return null;
    }

    return parsed as AdminSessionPayload;
  } catch {
    return null;
  }
}
