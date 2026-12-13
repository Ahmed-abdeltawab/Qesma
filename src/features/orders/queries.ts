import "server-only";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { planTiers, plans, type TierKey } from "@/db/schema";
import { getPaymentEnv } from "@/lib/env";
import type { PublicPaymentConfig } from "./types";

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

export function getPublicPaymentConfig(): PublicPaymentConfig {
  const paymentEnv = getPaymentEnv();

  return {
    instapayAddress: paymentEnv.INSTAPAY_ADDRESS.trim(),
    instapayRecipient: paymentEnv.INSTAPAY_RECIPIENT.trim(),
    vodafoneCashNumber: cleanPhoneDigits(paymentEnv.VODAFONE_CASH_NUMBER),
    vodafoneCashDisplay: formatVodafoneDisplay(paymentEnv.VODAFONE_CASH_NUMBER),
    supportWhatsappNumber: cleanPhoneDigits(paymentEnv.SUPPORT_WHATSAPP_NUMBER),
  };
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
