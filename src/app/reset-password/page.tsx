import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthCardSkeleton } from "@/features/auth/components/auth-page-shell";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { getAuthUser } from "@/features/auth/session";

export const metadata: Metadata = {
  title: "تعيين كلمة مرور جديدة",
  robots: {
    index: false,
    follow: false,
  },
};

async function ResetPasswordGate() {
  await connection();
  const user = await getAuthUser();
  if (!user) {
    redirect("/forgot-password?error=recovery_required");
  }
  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense fallback={<AuthCardSkeleton />}>
      <ResetPasswordGate />
    </React.Suspense>
  );
}
