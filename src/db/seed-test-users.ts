import { createClient, type User } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import { and, eq, ne } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { TEST_ACCOUNTS } from "../features/auth/test-accounts";
import { createPgPool } from "./pool";
import * as schema from "./schema";
import { userProfiles } from "./schema";

dotenv.config({ path: ".env.local" });

function isUniqueEmailViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = "code" in err ? String(err.code) : "";
  const constraint = "constraint" in err ? String(err.constraint) : "";
  return code === "23505" && constraint.includes("email");
}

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

  const connectionUrl =
    process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;
  if (!connectionUrl) {
    throw new Error(
      "DATABASE_URL_DIRECT or DATABASE_URL must be set in .env.local"
    );
  }

  const pool = createPgPool(connectionUrl, process.env.SUPABASE_CA_CERT);
  const db = drizzle(pool, { schema });

  try {
    const usersByEmail = new Map<string, User>();
    let page = 1;
    const perPage = 200;

    while (true) {
      const { data, error } = await supabase.auth.admin.listUsers({
        page,
        perPage,
      });
      if (error) {
        throw error;
      }

      for (const user of data.users) {
        if (user.email) {
          usersByEmail.set(user.email.trim().toLowerCase(), user);
        }
      }

      if (data.users.length < perPage) {
        break;
      }
      page += 1;
    }

    const summary: Array<{
      key: string;
      role: string;
      email: string;
      id: string;
      action: string;
    }> = [];

    for (const account of TEST_ACCOUNTS) {
      const normalizedEmail = account.email.trim().toLowerCase();
      const existing = usersByEmail.get(normalizedEmail);
      let user: User;
      let action: string;

      if (!existing) {
        const { data, error } = await supabase.auth.admin.createUser({
          email: normalizedEmail,
          email_confirm: true,
          user_metadata: {
            full_name: account.fullName,
            whatsapp_e164: account.whatsappE164,
            is_test_account: true,
          },
        });
        if (error || !data.user) {
          throw error ?? new Error(`Failed to create ${normalizedEmail}`);
        }
        user = data.user;
        action = "created";
      } else {
        const { data, error } = await supabase.auth.admin.updateUserById(
          existing.id,
          {
            email_confirm: true,
            user_metadata: {
              ...existing.user_metadata,
              full_name: account.fullName,
              whatsapp_e164: account.whatsappE164,
              is_test_account: true,
            },
          }
        );
        if (error || !data.user) {
          throw error ?? new Error(`Failed to update ${normalizedEmail}`);
        }
        user = data.user;
        action = "updated";
      }

      const upsertProfile = async () => {
        await db
          .insert(userProfiles)
          .values({
            id: user.id,
            email: normalizedEmail,
            fullName: account.fullName,
            whatsappE164: account.whatsappE164,
          })
          .onConflictDoUpdate({
            target: userProfiles.id,
            set: {
              email: normalizedEmail,
              fullName: account.fullName,
              whatsappE164: account.whatsappE164,
              updatedAt: new Date(),
            },
          });
      };

      try {
        await upsertProfile();
      } catch (err) {
        if (isUniqueEmailViolation(err)) {
          await db.transaction(async (tx) => {
            await tx
              .delete(userProfiles)
              .where(
                and(
                  eq(userProfiles.email, normalizedEmail),
                  ne(userProfiles.id, user.id)
                )
              );

            await tx
              .insert(userProfiles)
              .values({
                id: user.id,
                email: normalizedEmail,
                fullName: account.fullName,
                whatsappE164: account.whatsappE164,
              })
              .onConflictDoUpdate({
                target: userProfiles.id,
                set: {
                  email: normalizedEmail,
                  fullName: account.fullName,
                  whatsappE164: account.whatsappE164,
                  updatedAt: new Date(),
                },
              });
          });
        } else {
          throw err;
        }
      }

      summary.push({
        key: account.key,
        role: account.role,
        email: normalizedEmail,
        id: user.id,
        action,
      });
    }

    console.log("Seeded test accounts:");
    console.table(summary);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Test user seeding failed:", err);
  process.exit(1);
});
