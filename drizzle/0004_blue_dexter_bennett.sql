DELETE FROM "funnel_events" WHERE "plan_slug" IN (SELECT "slug" FROM "plans" WHERE "track" <> 'family') OR ("tier_key" IS NOT NULL AND "tier_key" <> 'monthly');--> statement-breakpoint
DELETE FROM "orders" WHERE "plan_id" IN (SELECT "id" FROM "plans" WHERE "track" <> 'family') OR "plan_tier_id" IN (SELECT "id" FROM "plan_tiers" WHERE "tier_key" <> 'monthly');--> statement-breakpoint
DELETE FROM "plan_tiers" WHERE "tier_key" <> 'monthly' OR "plan_id" IN (SELECT "id" FROM "plans" WHERE "track" <> 'family');--> statement-breakpoint
DELETE FROM "plans" WHERE "track" <> 'family';--> statement-breakpoint
ALTER TABLE "funnel_events" DROP CONSTRAINT "funnel_events_tier_key_check";--> statement-breakpoint
ALTER TABLE "plan_tiers" DROP CONSTRAINT "plan_tiers_tier_key_check";--> statement-breakpoint
ALTER TABLE "plans" DROP CONSTRAINT "plans_track_check";--> statement-breakpoint
ALTER TABLE "funnel_events" ADD CONSTRAINT "funnel_events_tier_key_check" CHECK ("funnel_events"."tier_key" IS NULL OR "funnel_events"."tier_key" IN ('monthly'));--> statement-breakpoint
ALTER TABLE "plan_tiers" ADD CONSTRAINT "plan_tiers_tier_key_check" CHECK ("plan_tiers"."tier_key" IN ('monthly'));--> statement-breakpoint
ALTER TABLE "plans" ADD CONSTRAINT "plans_track_check" CHECK ("plans"."track" IN ('family'));