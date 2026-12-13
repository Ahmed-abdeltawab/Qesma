import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { planTiers, plans, type TierKey } from "@/db/schema";
import { getPaymentEnv } from "@/lib/env";
import { computeSavingsPercent, normalizeEgyptPhone } from "@/lib/formatters";
import type {
  CheckoutPlanOption,
  CheckoutTierOption,
  PublicPaymentConfig,
} from "./types";

function formatVodafoneDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("01")) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return raw.trim();
}

function cleanPhoneDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

function normalizeSupportWhatsappDigits(raw: string): string {
  const e164 = normalizeEgyptPhone(raw);
  if (e164) {
    return e164.slice(1); // strip leading "+" -> "201XXXXXXXXX"
  }
  const digits = cleanPhoneDigits(raw);
  if (digits.startsWith("00")) {
    return digits.slice(2);
  }
  return digits;
}

export function getPublicPaymentConfig(): PublicPaymentConfig {
  const paymentEnv = getPaymentEnv();

  return {
    instapayAddress: paymentEnv.INSTAPAY_ADDRESS.trim(),
    instapayRecipient: paymentEnv.INSTAPAY_RECIPIENT.trim(),
    vodafoneCashNumber: cleanPhoneDigits(paymentEnv.VODAFONE_CASH_NUMBER),
    vodafoneCashDisplay: formatVodafoneDisplay(paymentEnv.VODAFONE_CASH_NUMBER),
    supportWhatsappNumber: normalizeSupportWhatsappDigits(
      paymentEnv.SUPPORT_WHATSAPP_NUMBER
    ),
  };
}

/**
 * Uncached live DB fetch for checkout so displayed prices always match
 * server-authoritative order creation pricing.
 */
export async function getCheckoutPlans(): Promise<CheckoutPlanOption[]> {
  const db = getDb();

  const rows = await db.query.plans.findMany({
    where: eq(plans.isActive, true),
    orderBy: [asc(plans.sortOrder)],
    columns: {
      id: true,
      slug: true,
      track: true,
      name: true,
      subtitle: true,
      badgeText: true,
      iconKey: true,
      officialMonthlyPriceEgp: true,
      guarantees: true,
    },
    with: {
      tiers: {
        where: eq(planTiers.isActive, true),
        orderBy: [asc(planTiers.sortOrder)],
        columns: {
          id: true,
          tierKey: true,
          label: true,
          periodText: true,
          durationDays: true,
          priceEgp: true,
          isDefault: true,
          sortOrder: true,
        },
      },
    },
  });

  const checkoutPlans: CheckoutPlanOption[] = [];

  for (const row of rows) {
    if (!row.tiers || row.tiers.length === 0) {
      continue;
    }

    const tiers: CheckoutTierOption[] = row.tiers.map((tier) => ({
      id: tier.id,
      tierKey: tier.tierKey,
      label: tier.label,
      periodText: tier.periodText,
      durationDays: tier.durationDays,
      priceEgp: tier.priceEgp,
      isDefault: tier.isDefault,
      sortOrder: tier.sortOrder,
    }));

    const defaultTier = tiers.find((tier) => tier.isDefault) ?? tiers[0];
    const monthlyTier =
      tiers.find((tier) => tier.tierKey === "monthly") ?? defaultTier;

    const savingsPercent = computeSavingsPercent(
      row.officialMonthlyPriceEgp,
      monthlyTier.priceEgp
    );

    const displayBadge =
      row.track === "family" && savingsPercent !== null
        ? `وفّر ${savingsPercent}%`
        : row.badgeText;

    checkoutPlans.push({
      id: row.id,
      slug: row.slug,
      track: row.track,
      name: row.name,
      subtitle: row.subtitle,
      displayBadge,
      iconKey: row.iconKey,
      officialMonthlyPriceEgp: row.officialMonthlyPriceEgp,
      savingsPercent,
      guarantees: Array.isArray(row.guarantees) ? row.guarantees : [],
      defaultTierKey: defaultTier.tierKey,
      tiers,
    });
  }

  return checkoutPlans;
}

export interface ActivePlanAndTier {
  plan: {
    id: string;
    slug: string;
    name: string;
  };
  tier: {
    id: string;
    tierKey: TierKey;
    label: string;
    durationDays: number;
    priceEgp: number;
    unitCostEgp: number | null;
  };
}

export async function getActivePlanAndTierForOrder(
  planSlug: string,
  tierKey: TierKey
): Promise<ActivePlanAndTier | null> {
  const db = getDb();

  const plan = await db.query.plans.findFirst({
    where: and(eq(plans.slug, planSlug), eq(plans.isActive, true)),
    columns: {
      id: true,
      slug: true,
      name: true,
    },
    with: {
      tiers: {
        where: and(eq(planTiers.tierKey, tierKey), eq(planTiers.isActive, true)),
        columns: {
          id: true,
          tierKey: true,
          label: true,
          durationDays: true,
          priceEgp: true,
          unitCostEgp: true,
        },
        limit: 1,
      },
    },
  });

  if (!plan || plan.tiers.length === 0) {
    return null;
  }

  return {
    plan: {
      id: plan.id,
      slug: plan.slug,
      name: plan.name,
    },
    tier: plan.tiers[0],
  };
}
