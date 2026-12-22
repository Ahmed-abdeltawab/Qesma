"use server";

import { redirect } from "next/navigation";
import { getSiteUrl } from "@/lib/env";
import { DEFAULT_AUTH_REDIRECT, sanitizeAuthNextPath } from "./redirect";
import { createSupabaseServerClient } from "./supabase-server";
import type { AuthActionState } from "./types";

function getSiteOrigin(): string {
  return getSiteUrl().replace(/\/+$/, "");
}

function getStringField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function signInWithGoogleAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const safeNext = sanitizeAuthNextPath(
    getStringField(formData, "next"),
    DEFAULT_AUTH_REDIRECT
  );

  let redirectUrl: string | null = null;

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${getSiteOrigin()}/auth/callback?next=${encodeURIComponent(safeNext)}`,
      },
    });

    if (error || !data.url) {
      console.error(
        "Supabase Google OAuth error:",
        error?.code ?? error?.message ?? "missing_redirect_url"
      );
      return {
        error:
          "تعذر بدء تسجيل الدخول بحساب Google حالياً. يرجى المحاولة مرة أخرى.",
      };
    }

    redirectUrl = data.url;
  } catch (err) {
    console.error("signInWithGoogleAction failed:", err);
    return {
      error:
        "تعذر بدء تسجيل الدخول بحساب Google حالياً. يرجى المحاولة مرة أخرى.",
    };
  }

  redirect(redirectUrl);
}

export async function logoutAction(): Promise<void> {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch (err) {
    console.error("logoutAction failed:", err);
  }
  redirect("/");
}
