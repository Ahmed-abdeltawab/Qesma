WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY owner_user_id, plan_id
      ORDER BY
        occupied_seats DESC,
        CASE status
          WHEN 'active' THEN 0
          WHEN 'full' THEN 1
          WHEN 'paused' THEN 2
          ELSE 3
        END,
        created_at DESC
    ) AS rn
  FROM owner_listings
  WHERE status IN ('pending_review', 'active', 'paused', 'full')
)
UPDATE owner_listings
SET
  status = 'rejected',
  reviewed_at = COALESCE(reviewed_at, now()),
  rejected_at = COALESCE(rejected_at, now()),
  rejection_reason = COALESCE(
    rejection_reason,
    'تم إغلاق العرض المكرر تلقائياً — يمكنك تعديل عدد المقاعد من مجموعتك الحالية لنفس الباقة.'
  ),
  updated_at = now()
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);
--> statement-breakpoint
CREATE UNIQUE INDEX "owner_listings_one_open_per_owner_plan_uq" ON "owner_listings" USING btree ("owner_user_id","plan_id") WHERE "owner_listings"."status" IN ('pending_review', 'active', 'paused', 'full');
