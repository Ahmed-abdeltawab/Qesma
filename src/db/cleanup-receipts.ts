import * as dotenv from "dotenv";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { drizzle } from "drizzle-orm/node-postgres";
import { createPgPool } from "./pool";
import * as schema from "./schema";
import { orders } from "./schema";

dotenv.config({ path: ".env.local" });

const RECEIPTS_BUCKET = "receipts";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const PAGE_SIZE = 100;

interface StorageObjectCandidate {
  path: string;
  createdAtMs: number;
}

async function listBucketObjects(
  supabase: SupabaseClient
): Promise<StorageObjectCandidate[]> {
  const candidates: StorageObjectCandidate[] = [];
  let rootOffset = 0;

  while (true) {
    const { data: rootEntries, error: rootError } = await supabase.storage
      .from(RECEIPTS_BUCKET)
      .list("", { limit: PAGE_SIZE, offset: rootOffset });

    if (rootError) {
      throw new Error(`Failed to list receipts root: ${rootError.message}`);
    }
    if (!rootEntries || rootEntries.length === 0) {
      break;
    }

    for (const entry of rootEntries) {
      if (entry.id !== null) {
        if (entry.created_at) {
          candidates.push({
            path: entry.name,
            createdAtMs: Date.parse(entry.created_at),
          });
        }
        continue;
      }

      let folderOffset = 0;
      while (true) {
        const { data: nestedEntries, error: nestedError } =
          await supabase.storage
            .from(RECEIPTS_BUCKET)
            .list(entry.name, { limit: PAGE_SIZE, offset: folderOffset });

        if (nestedError) {
          throw new Error(
            `Failed to list folder "${entry.name}": ${nestedError.message}`
          );
        }
        if (!nestedEntries || nestedEntries.length === 0) {
          break;
        }

        for (const item of nestedEntries) {
          if (item.id !== null && item.created_at) {
            candidates.push({
              path: `${entry.name}/${item.name}`,
              createdAtMs: Date.parse(item.created_at),
            });
          }
        }

        if (nestedEntries.length < PAGE_SIZE) {
          break;
        }
        folderOffset += PAGE_SIZE;
      }
    }

    if (rootEntries.length < PAGE_SIZE) {
      break;
    }
    rootOffset += PAGE_SIZE;
  }

  return candidates;
}

async function main() {
  const isDryRun = process.argv.includes("--dry-run");
  const connectionUrl =
    process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!connectionUrl || !supabaseUrl || !secretKey) {
    throw new Error(
      "DATABASE_URL(_DIRECT), NEXT_PUBLIC_SUPABASE_URL, and SUPABASE_SECRET_KEY must be set"
    );
  }

  const supabase = createClient(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const pool = createPgPool(connectionUrl, process.env.SUPABASE_CA_CERT);
  const db = drizzle(pool, { schema });

  try {
    const objects = await listBucketObjects(supabase);
    const cutoffMs = Date.now() - MAX_AGE_MS;
    const staleObjects = objects.filter(
      (obj) => Number.isFinite(obj.createdAtMs) && obj.createdAtMs < cutoffMs
    );

    if (staleObjects.length === 0) {
      console.log("No receipt objects older than 24h found.");
      return;
    }

    const orderPaths = await db
      .select({ receiptStoragePath: orders.receiptStoragePath })
      .from(orders);

    const referencedPaths = new Set<string>();
    for (const row of orderPaths) {
      const normalized = row.receiptStoragePath.replace(/^receipts\//, "");
      referencedPaths.add(row.receiptStoragePath);
      referencedPaths.add(normalized);
    }

    const orphanPaths = staleObjects
      .map((obj) => obj.path)
      .filter((path) => !referencedPaths.has(path));

    if (orphanPaths.length === 0) {
      console.log("All stale receipt objects are linked to existing orders.");
      return;
    }

    if (isDryRun) {
      console.log(
        `[dry-run] Would delete ${orphanPaths.length} orphaned receipt object(s):`
      );
      for (const path of orphanPaths) {
        console.log(` - ${path}`);
      }
      return;
    }

    const { error: removeError } = await supabase.storage
      .from(RECEIPTS_BUCKET)
      .remove(orphanPaths);

    if (removeError) {
      throw new Error(
        `Failed to delete orphaned receipts: ${removeError.message}`
      );
    }

    console.log(
      `Deleted ${orphanPaths.length} orphaned receipt object(s) from "${RECEIPTS_BUCKET}".`
    );
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Receipt cleanup failed:", err);
  process.exit(1);
});
