import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const RECEIPTS_BUCKET = "receipts";
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"];

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !secretKey || secretKey === "sb_secret_your_secret_key") {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and a valid SUPABASE_SECRET_KEY must be set in .env.local"
    );
  }

  const supabase = createClient(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data: buckets, error: listError } =
    await supabase.storage.listBuckets();
  if (listError) {
    throw listError;
  }

  const existing = buckets.find((bucket) => bucket.name === RECEIPTS_BUCKET);

  const bucketOptions = {
    public: false,
    fileSizeLimit: MAX_FILE_SIZE_BYTES,
    allowedMimeTypes: ALLOWED_MIME_TYPES,
  };

  if (!existing) {
    const { error: createError } = await supabase.storage.createBucket(
      RECEIPTS_BUCKET,
      bucketOptions
    );
    if (createError) {
      throw createError;
    }
    console.log(`Created private storage bucket "${RECEIPTS_BUCKET}".`);
  } else {
    const { error: updateError } = await supabase.storage.updateBucket(
      RECEIPTS_BUCKET,
      bucketOptions
    );
    if (updateError) {
      throw updateError;
    }
    console.log(
      `Updated private storage bucket "${RECEIPTS_BUCKET}" configuration.`
    );
  }
}

main().catch((err) => {
  console.error("Storage setup failed:", err);
  process.exit(1);
});
