import { z } from "zod";
import { PLAN_TRACKS, TIER_KEYS } from "@/db/schema";

export const planTrackSchema = z.enum(PLAN_TRACKS);

export const catalogTrackFilterSchema = z.enum(["all", ...PLAN_TRACKS]);

export const tierKeySchema = z.enum(TIER_KEYS);

export const planSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9-]+$/);

export const catalogQueryParamsSchema = z.object({
  track: planTrackSchema.optional(),
});
