import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import type { Pool } from "pg";
import { getDbEnv } from "@/lib/env";
import { createPgPool } from "./pool";
import * as schema from "./schema";

declare global {
  var __qismaPgPool: Pool | undefined;
}

export function getPool(): Pool {
  if (process.env.NODE_ENV !== "production" && globalThis.__qismaPgPool) {
    return globalThis.__qismaPgPool;
  }

  const { DATABASE_URL, SUPABASE_CA_CERT } = getDbEnv();
  const pool = createPgPool(DATABASE_URL, SUPABASE_CA_CERT);

  if (process.env.NODE_ENV !== "production") {
    globalThis.__qismaPgPool = pool;
  }

  return pool;
}

export function getDb() {
  return drizzle(getPool(), { schema });
}

export type Database = ReturnType<typeof getDb>;
