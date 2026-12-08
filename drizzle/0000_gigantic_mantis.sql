CREATE TABLE "funnel_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_type" text NOT NULL,
	"plan_slug" text,
	"tier_key" text,
	"order_id" uuid,
	"session_id" text NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "funnel_events_type_check" CHECK ("funnel_events"."event_type" IN ('plan_viewed', 'checkout_started', 'receipt_uploaded', 'owner_waitlist_submitted', 'whatsapp_clicked', 'tracking_viewed')),
	CONSTRAINT "funnel_events_tier_key_check" CHECK ("funnel_events"."tier_key" IS NULL OR "funnel_events"."tier_key" IN ('3d', '7d', 'monthly'))
);
--> statement-breakpoint
ALTER TABLE "funnel_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "order_status_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"from_status" text,
	"to_status" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "order_status_events_from_check" CHECK ("order_status_events"."from_status" IS NULL OR "order_status_events"."from_status" IN ('pending_review', 'payment_verified', 'invite_sent', 'active', 'rejected', 'cancelled')),
	CONSTRAINT "order_status_events_to_check" CHECK ("order_status_events"."to_status" IN ('pending_review', 'payment_verified', 'invite_sent', 'active', 'rejected', 'cancelled'))
);
--> statement-breakpoint
ALTER TABLE "order_status_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_code" text NOT NULL,
	"tracking_token" text NOT NULL,
	"plan_id" uuid NOT NULL,
	"plan_tier_id" uuid NOT NULL,
	"renewal_of_order_id" uuid,
	"plan_name_snapshot" text NOT NULL,
	"tier_label_snapshot" text NOT NULL,
	"duration_days_snapshot" integer NOT NULL,
	"amount_egp" integer NOT NULL,
	"unit_cost_egp_snapshot" integer,
	"customer_email" text NOT NULL,
	"customer_whatsapp_e164" text NOT NULL,
	"payment_method" text NOT NULL,
	"receipt_storage_path" text NOT NULL,
	"status" text DEFAULT 'pending_review' NOT NULL,
	"fulfillment_account_label" text,
	"admin_note" text,
	"rejection_reason" text,
	"verified_at" timestamp with time zone,
	"invite_sent_at" timestamp with time zone,
	"activated_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"rejected_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_order_code_unique" UNIQUE("order_code"),
	CONSTRAINT "orders_tracking_token_unique" UNIQUE("tracking_token"),
	CONSTRAINT "orders_payment_method_check" CHECK ("orders"."payment_method" IN ('instapay', 'vodafone_cash')),
	CONSTRAINT "orders_status_check" CHECK ("orders"."status" IN ('pending_review', 'payment_verified', 'invite_sent', 'active', 'rejected', 'cancelled')),
	CONSTRAINT "orders_amount_positive_check" CHECK ("orders"."amount_egp" > 0),
	CONSTRAINT "orders_duration_positive_check" CHECK ("orders"."duration_days_snapshot" > 0),
	CONSTRAINT "orders_unit_cost_non_negative_check" CHECK ("orders"."unit_cost_egp_snapshot" IS NULL OR "orders"."unit_cost_egp_snapshot" >= 0),
	CONSTRAINT "orders_active_timestamps_check" CHECK (("orders"."status" <> 'active') OR ("orders"."activated_at" IS NOT NULL AND "orders"."expires_at" IS NOT NULL)),
	CONSTRAINT "orders_rejected_timestamp_check" CHECK (("orders"."status" <> 'rejected') OR ("orders"."rejected_at" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "orders" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "owner_waitlist" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_name" text NOT NULL,
	"available_seats" integer NOT NULL,
	"whatsapp_e164" text NOT NULL,
	"notes" text,
	"contacted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "owner_waitlist_seats_range_check" CHECK ("owner_waitlist"."available_seats" BETWEEN 1 AND 5)
);
--> statement-breakpoint
ALTER TABLE "owner_waitlist" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "plan_tiers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"tier_key" text NOT NULL,
	"label" text NOT NULL,
	"period_text" text NOT NULL,
	"duration_days" integer NOT NULL,
	"price_egp" integer NOT NULL,
	"unit_cost_egp" integer,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plan_tiers_plan_tier_uq" UNIQUE("plan_id","tier_key"),
	CONSTRAINT "plan_tiers_id_plan_id_uq" UNIQUE("id","plan_id"),
	CONSTRAINT "plan_tiers_tier_key_check" CHECK ("plan_tiers"."tier_key" IN ('3d', '7d', 'monthly')),
	CONSTRAINT "plan_tiers_duration_positive_check" CHECK ("plan_tiers"."duration_days" > 0),
	CONSTRAINT "plan_tiers_price_positive_check" CHECK ("plan_tiers"."price_egp" > 0),
	CONSTRAINT "plan_tiers_unit_cost_non_negative_check" CHECK ("plan_tiers"."unit_cost_egp" IS NULL OR "plan_tiers"."unit_cost_egp" >= 0)
);
--> statement-breakpoint
ALTER TABLE "plan_tiers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"track" text NOT NULL,
	"name" text NOT NULL,
	"subtitle" text NOT NULL,
	"badge_text" text,
	"icon_key" text NOT NULL,
	"official_monthly_price_egp" integer,
	"guarantees" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plans_slug_unique" UNIQUE("slug"),
	CONSTRAINT "plans_track_check" CHECK ("plans"."track" IN ('family', 'ai')),
	CONSTRAINT "plans_official_price_positive_check" CHECK ("plans"."official_monthly_price_egp" IS NULL OR "plans"."official_monthly_price_egp" > 0)
);
--> statement-breakpoint
ALTER TABLE "plans" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "funnel_events" ADD CONSTRAINT "funnel_events_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_status_events" ADD CONSTRAINT "order_status_events_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_plan_tier_plan_fk" FOREIGN KEY ("plan_tier_id","plan_id") REFERENCES "public"."plan_tiers"("id","plan_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_renewal_of_order_fk" FOREIGN KEY ("renewal_of_order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_tiers" ADD CONSTRAINT "plan_tiers_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "funnel_events_type_created_idx" ON "funnel_events" USING btree ("event_type","created_at");--> statement-breakpoint
CREATE INDEX "funnel_events_plan_slug_idx" ON "funnel_events" USING btree ("plan_slug");--> statement-breakpoint
CREATE INDEX "order_status_events_order_created_idx" ON "order_status_events" USING btree ("order_id","created_at");--> statement-breakpoint
CREATE INDEX "orders_status_created_idx" ON "orders" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "orders_customer_whatsapp_idx" ON "orders" USING btree ("customer_whatsapp_e164");--> statement-breakpoint
CREATE INDEX "orders_plan_id_idx" ON "orders" USING btree ("plan_id");--> statement-breakpoint
CREATE INDEX "orders_active_expires_at_idx" ON "orders" USING btree ("expires_at") WHERE "orders"."status" = 'active';--> statement-breakpoint
CREATE INDEX "owner_waitlist_created_idx" ON "owner_waitlist" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "plan_tiers_one_default_per_plan_idx" ON "plan_tiers" USING btree ("plan_id") WHERE "plan_tiers"."is_default" = true;--> statement-breakpoint
CREATE INDEX "plans_track_active_sort_idx" ON "plans" USING btree ("track","is_active","sort_order");