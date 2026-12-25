import { addDays } from "date-fns";
import { customAlphabet, nanoid } from "nanoid";

const CROCKFORD_BASE32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const orderCodeGenerator = customAlphabet(CROCKFORD_BASE32, 6);

const ARABIC_INDIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const EASTERN_ARABIC_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function toAsciiDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (char) => String(ARABIC_INDIC_DIGITS.indexOf(char)))
    .replace(/[۰-۹]/g, (char) => String(EASTERN_ARABIC_DIGITS.indexOf(char)));
}

export function formatEgp(amount: number): string {
  return amount.toLocaleString("en-US");
}

export function computeSavingsPercent(
  officialMonthlyPriceEgp: number | null | undefined,
  monthlyPriceEgp: number
): number | null {
  if (
    officialMonthlyPriceEgp == null ||
    officialMonthlyPriceEgp <= 0 ||
    officialMonthlyPriceEgp <= monthlyPriceEgp
  ) {
    return null;
  }

  return Math.round(
    ((officialMonthlyPriceEgp - monthlyPriceEgp) / officialMonthlyPriceEgp) *
      100
  );
}

/**
 * Normalizes Egyptian mobile numbers (including Arabic-Indic numerals) to E.164 (`+201[0125]XXXXXXXX`).
 * Returns `null` if the input is not a valid Egyptian mobile number.
 */
export function normalizeEgyptPhone(raw: string): string | null {
  const ascii = toAsciiDigits(raw).trim();
  const stripped = ascii.replace(/[\s\-().]/g, "");

  let localNineDigits: string | null = null;

  if (/^01[0125]\d{8}$/.test(stripped)) {
    localNineDigits = stripped.slice(1);
  } else if (/^201[0125]\d{8}$/.test(stripped)) {
    localNineDigits = stripped.slice(2);
  } else if (/^\+201[0125]\d{8}$/.test(stripped)) {
    localNineDigits = stripped.slice(3);
  } else if (/^00201[0125]\d{8}$/.test(stripped)) {
    localNineDigits = stripped.slice(4);
  }

  return localNineDigits ? `+20${localNineDigits}` : null;
}

export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) return "***";

  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);

  return `${visible}***@${domain}`;
}

export function maskPhone(e164: string): string {
  const clean = e164.trim();
  if (clean.length < 7) return "***";
  return `${clean.slice(0, 5)}*****${clean.slice(-3)}`;
}

export function generateOrderCode(): string {
  return `QSM-${orderCodeGenerator()}`;
}

export function generateTrackingToken(): string {
  return nanoid(21);
}

export function isOrderExpired(
  order: { status: string; expiresAt: Date | null },
  now: Date = new Date()
): boolean {
  return (
    order.status === "active" &&
    order.expiresAt !== null &&
    order.expiresAt.getTime() <= now.getTime()
  );
}

export function computeSubscriptionExpiresAt(
  activatedAt: Date,
  durationDays: number
): Date {
  return addDays(activatedAt, Math.max(1, durationDays));
}
