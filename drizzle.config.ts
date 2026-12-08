import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const connectionUrl =
  process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;

if (!connectionUrl) {
  throw new Error("DATABASE_URL_DIRECT or DATABASE_URL must be set");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  schemaFilter: ["public"],
  entities: {
    roles: {
      provider: "supabase",
    },
  },
  dbCredentials: {
    url: connectionUrl,
  },
  strict: true,
  verbose: true,
});
