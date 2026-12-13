import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { Pool } from "pg";
import { getDbEnv } from "@/lib/env";
import { createPgPool } from "./pool";
import * as schema from "./schema";

declare global {
  var __qismaPgPool: Pool | undefined;
  var __qismaDb: NodePgDatabase<typeof schema> | undefined;
}

export function getPool(): Pool {
  if (globalThis.__qismaPgPool) {
    return globalThis.__qismaPgPool;
  }

  const { DATABASE_URL, SUPABASE_CA_CERT } = getDbEnv();
  const pool = createPgPool(DATABASE_URL, SUPABASE_CA_CERT);
  globalThis.__qismaPgPool = pool;

  return pool;
}

export function getDb(): NodePgDatabase<typeof schema> {
  if (globalThis.__qismaDb) {
    return globalThis.__qismaDb;
  }

  const db = drizzle(getPool(), { schema });
  globalThis.__qismaDb = db;
  return db;
}

export type Database = ReturnType<typeof getDb>;
