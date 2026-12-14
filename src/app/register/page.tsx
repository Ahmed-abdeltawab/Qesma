import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthCardSkeleton } from "@/features/auth/components/auth-page-shell";
import { RegisterForm } from "@/features/auth/components/register-form";
import { DEFAULT_AUTH_REDIRECT, sanitizeAuthNextPath } from "@/features/auth/redirect";
import { getAuthUser } from "@/features/auth/session";

export const metadata: Metadata = {
  title: "إنشاء حساب جديد",
  robots: {
    index: false,
    follow: false,
  },
};

interface RegisterPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
}

async function RegisterGate({
  searchParams,
}: {
  searchParams: RegisterPageProps["searchParams"];
}) {
  await connection();
  const [resolvedParams, user] = await Promise.all([
    searchParams,
    getAuthUser(),
  ]);

  const safeNext = sanitizeAuthNextPath(
    getSingleParam(resolvedParams.next),
    DEFAULT_AUTH_REDIRECT
  );

  if (user) {
    redirect(safeNext);
  }

  return <RegisterForm nextPath={safeNext} />;
}

export default function RegisterPage({ searchParams }: RegisterPageProps) {
  return (
    <React.Suspense fallback={<AuthCardSkeleton />}>
      <RegisterGate searchParams={searchParams} />
    </React.Suspense>
  );
}
