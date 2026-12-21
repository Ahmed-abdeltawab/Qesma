DROP TABLE "owner_waitlist" CASCADE;--> statement-breakpoint
ALTER TABLE "funnel_events" DROP CONSTRAINT "funnel_events_type_check";--> statement-breakpoint
ALTER TABLE "funnel_events" ADD CONSTRAINT "funnel_events_type_check" CHECK ("funnel_events"."event_type" IN ('plan_viewed', 'checkout_started', 'receipt_uploaded', 'owner_listing_created', 'whatsapp_clicked', 'tracking_viewed'));