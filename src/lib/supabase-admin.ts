import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdminEnv } from "./env";

export const RECEIPTS_BUCKET = "receipts" as const;
export const OWNER_PROOFS_BUCKET = "owner-proofs" as const;

let cachedAdminClient: SupabaseClient | undefined;

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedAdminClient) {
    return cachedAdminClient;
  }

  const { NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY } =
    getSupabaseAdminEnv();

  cachedAdminClient = createClient(
    NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SECRET_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  return cachedAdminClient;
}
