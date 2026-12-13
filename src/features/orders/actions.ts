"use server";

import { getDb } from "@/db";
import { funnelEvents, type TierKey } from "@/db/schema";
import { recordCheckoutStartedSchema } from "./schemas";

export async function recordCheckoutStartedAction(input: {
  planSlug: string;
  tierKey: TierKey;
  sessionId: string;
}): Promise<{ ok: boolean }> {
  const parsed = recordCheckoutStartedSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false };
  }

  try {
    const db = getDb();
    await db.insert(funnelEvents).values({
      eventType: "checkout_started",
      planSlug: parsed.data.planSlug,
      tierKey: parsed.data.tierKey,
      sessionId: parsed.data.sessionId,
    });
    return { ok: true };
  } catch (err) {
    console.error("Failed to record checkout_started event:", err);
    return { ok: false };
  }
}
