import "server-only";
import { z } from "zod";

const dbEnvSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required in environment variables"),
  DATABASE_URL_DIRECT: z.string().min(1).optional(),
  SUPABASE_CA_CERT: z.string().min(1).optional(),
});

const supabasePublicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(
      1,
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required in environment variables"
    ),
});

const supabaseAdminEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL"),
  SUPABASE_SECRET_KEY: z
    .string()
    .min(1, "SUPABASE_SECRET_KEY is required in environment variables"),
});

const supportWhatsappEnvSchema = z.object({
  SUPPORT_WHATSAPP_NUMBER: z
    .string()
    .min(1, "SUPPORT_WHATSAPP_NUMBER is required in environment variables"),
});

const paymentEnvSchema = z.object({
  INSTAPAY_ADDRESS: z
    .string()
    .min(1, "INSTAPAY_ADDRESS is required in environment variables"),
  INSTAPAY_RECIPIENT: z
    .string()
    .min(1, "INSTAPAY_RECIPIENT is required in environment variables"),
  VODAFONE_CASH_NUMBER: z
    .string()
    .min(1, "VODAFONE_CASH_NUMBER is required in environment variables"),
  SUPPORT_WHATSAPP_NUMBER: z
    .string()
    .min(1, "SUPPORT_WHATSAPP_NUMBER is required in environment variables"),
});

const adminAuthEnvSchema = z.object({
  ADMIN_PASSWORD: z
    .string()
    .min(1, "ADMIN_PASSWORD is required in environment variables"),
  ADMIN_SESSION_SECRET: z
    .string()
    .min(32, "ADMIN_SESSION_SECRET must be at least 32 characters long"),
});

export function getDbEnv() {
  return dbEnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    DATABASE_URL_DIRECT: process.env.DATABASE_URL_DIRECT || undefined,
    SUPABASE_CA_CERT: process.env.SUPABASE_CA_CERT || undefined,
  });
}

export function getSupabasePublicEnv() {
  return supabasePublicEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}

export function getSupabaseAdminEnv() {
  return supabaseAdminEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  });
}

export function getSupportWhatsappEnv() {
  return supportWhatsappEnvSchema.parse({
    SUPPORT_WHATSAPP_NUMBER: process.env.SUPPORT_WHATSAPP_NUMBER,
  });
}

export function getPaymentEnv() {
  return paymentEnvSchema.parse({
    INSTAPAY_ADDRESS: process.env.INSTAPAY_ADDRESS,
    INSTAPAY_RECIPIENT: process.env.INSTAPAY_RECIPIENT,
    VODAFONE_CASH_NUMBER: process.env.VODAFONE_CASH_NUMBER,
    SUPPORT_WHATSAPP_NUMBER: process.env.SUPPORT_WHATSAPP_NUMBER,
  });
}

export function getAdminAuthEnv() {
  return adminAuthEnvSchema.parse({
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
  });
}

export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:4827";
}
