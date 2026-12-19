CREATE TABLE "owner_listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"plan_id" uuid NOT NULL,
	"owner_display_name" text NOT NULL,
	"total_seats" integer NOT NULL,
	"occupied_seats" integer DEFAULT 0 NOT NULL,
	"payout_method" text NOT NULL,
	"payout_account" text NOT NULL,
	"whatsapp_e164" text NOT NULL,
	"notes" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "owner_listings_total_seats_check" CHECK ("owner_listings"."total_seats" BETWEEN 1 AND 10),
	CONSTRAINT "owner_listings_occupied_seats_check" CHECK ("owner_listings"."occupied_seats" >= 0 AND "owner_listings"."occupied_seats" <= "owner_listings"."total_seats"),
	CONSTRAINT "owner_listings_payout_method_check" CHECK ("owner_listings"."payout_method" IN ('instapay', 'vodafone_cash')),
	CONSTRAINT "owner_listings_status_check" CHECK ("owner_listings"."status" IN ('active', 'paused', 'full', 'pending_review'))
);
--> statement-breakpoint
ALTER TABLE "owner_listings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "funnel_events" DROP CONSTRAINT "funnel_events_type_check";--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "owner_listing_id" uuid;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "category" text DEFAULT 'streaming' NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "max_shareable_seats" integer DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "owner_payout_per_seat_egp" integer DEFAULT 40 NOT NULL;--> statement-breakpoint
ALTER TABLE "owner_listings" ADD CONSTRAINT "owner_listings_owner_user_id_user_profiles_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "owner_listings" ADD CONSTRAINT "owner_listings_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "owner_listings_plan_status_idx" ON "owner_listings" USING btree ("plan_id","status","created_at");--> statement-breakpoint
CREATE INDEX "owner_listings_owner_user_idx" ON "owner_listings" USING btree ("owner_user_id","created_at");--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_owner_listing_fk" FOREIGN KEY ("owner_listing_id") REFERENCES "public"."owner_listings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "orders_owner_listing_idx" ON "orders" USING btree ("owner_listing_id");--> statement-breakpoint
CREATE INDEX "plans_category_active_sort_idx" ON "plans" USING btree ("category","is_active","sort_order");--> statement-breakpoint
ALTER TABLE "funnel_events" ADD CONSTRAINT "funnel_events_type_check" CHECK ("funnel_events"."event_type" IN ('plan_viewed', 'checkout_started', 'receipt_uploaded', 'owner_waitlist_submitted', 'owner_listing_created', 'whatsapp_clicked', 'tracking_viewed'));--> statement-breakpoint
ALTER TABLE "plans" ADD CONSTRAINT "plans_category_check" CHECK ("plans"."category" IN ('streaming', 'music', 'cloud', 'productivity'));--> statement-breakpoint
ALTER TABLE "plans" ADD CONSTRAINT "plans_max_seats_range_check" CHECK ("plans"."max_shareable_seats" BETWEEN 1 AND 10);--> statement-breakpoint
ALTER TABLE "plans" ADD CONSTRAINT "plans_owner_payout_positive_check" CHECK ("plans"."owner_payout_per_seat_egp" > 0);
--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE "owner_listings" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE "owner_listings" FROM authenticated;
  END IF;
END $$;
