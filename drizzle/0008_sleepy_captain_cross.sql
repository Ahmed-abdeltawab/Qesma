ALTER TABLE "owner_listings" DROP CONSTRAINT "owner_listings_payout_method_check";--> statement-breakpoint
ALTER TABLE "owner_listings" DROP CONSTRAINT "owner_listings_status_check";--> statement-breakpoint
ALTER TABLE "owner_listings" ALTER COLUMN "payout_method" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "owner_listings" ALTER COLUMN "payout_account" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "owner_listings" ALTER COLUMN "status" SET DEFAULT 'pending_review';--> statement-breakpoint
ALTER TABLE "owner_listings" ADD COLUMN "proof_storage_path" text;--> statement-breakpoint
ALTER TABLE "owner_listings" ADD COLUMN "rejection_reason" text;--> statement-breakpoint
ALTER TABLE "owner_listings" ADD COLUMN "admin_note" text;--> statement-breakpoint
ALTER TABLE "owner_listings" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "owner_listings" ADD COLUMN "rejected_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "owner_listings_status_created_idx" ON "owner_listings" USING btree ("status","created_at");--> statement-breakpoint
ALTER TABLE "owner_listings" ADD CONSTRAINT "owner_listings_rejected_timestamp_check" CHECK (("owner_listings"."status" <> 'rejected') OR ("owner_listings"."rejected_at" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "owner_listings" ADD CONSTRAINT "owner_listings_payout_method_check" CHECK ("owner_listings"."payout_method" IS NULL OR "owner_listings"."payout_method" IN ('instapay', 'vodafone_cash'));--> statement-breakpoint
ALTER TABLE "owner_listings" ADD CONSTRAINT "owner_listings_status_check" CHECK ("owner_listings"."status" IN ('pending_review', 'active', 'paused', 'full', 'rejected'));