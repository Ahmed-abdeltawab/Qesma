ALTER TABLE "orders" ADD COLUMN "invite_proof_storage_path" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "owner_response_minutes" integer;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "confirmed_by" text;--> statement-breakpoint
CREATE INDEX "orders_owner_listing_status_idx" ON "orders" USING btree ("owner_listing_id","status","created_at");--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_owner_response_minutes_check" CHECK ("orders"."owner_response_minutes" IS NULL OR "orders"."owner_response_minutes" >= 0);--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_confirmed_by_check" CHECK ("orders"."confirmed_by" IS NULL OR "orders"."confirmed_by" IN ('subscriber', 'admin', 'auto_48h'));