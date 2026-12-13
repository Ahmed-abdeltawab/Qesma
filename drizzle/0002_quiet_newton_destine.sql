CREATE INDEX "funnel_events_order_id_idx" ON "funnel_events" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "orders_plan_tier_plan_idx" ON "orders" USING btree ("plan_tier_id","plan_id");--> statement-breakpoint
CREATE INDEX "orders_renewal_of_order_idx" ON "orders" USING btree ("renewal_of_order_id");