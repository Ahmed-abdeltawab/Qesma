import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAdminSession } from "@/features/admin/auth";
import { AdminLoginForm } from "@/features/admin/components/admin-login-form";

export const metadata: Metadata = {
  title: "تسجيل دخول الأدمن",
  robots: {
    index: false,
    follow: false,
  },
};

async function AdminLoginGate() {
  await connection();
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }
  return <AdminLoginForm />;
}

export default function AdminLoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center p-6">
          <div className="qisma-glass-card h-[380px] w-full max-w-[440px] animate-pulse rounded-(--qisma-radius-lg)" />
        </div>
      }
    >
      <AdminLoginGate />
    </React.Suspense>
  );
}
