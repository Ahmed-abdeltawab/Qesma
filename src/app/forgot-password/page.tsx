import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthCardSkeleton } from "@/features/auth/components/auth-page-shell";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { DEFAULT_AUTH_REDIRECT } from "@/features/auth/redirect";
import { getAuthUser } from "@/features/auth/session";

export const metadata: Metadata = {
  title: "نسيت كلمة المرور",
  robots: {
    index: false,
    follow: false,
  },
};

const FORGOT_ERROR_MESSAGES: Record<string, string> = {
  recovery_required:
    "يرجى إدخال بريدك الإلكتروني لطلب رابط إعادة تعيين كلمة المرور أولاً.",
  recovery_expired:
    "انتهت صلاحية رابط إعادة التعيين أو تم استخدامه مسبقاً. يرجى طلب رابط جديد.",
};

interface ForgotPasswordPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
}

async function ForgotPasswordGate({
  searchParams,
}: {
  searchParams: ForgotPasswordPageProps["searchParams"];
}) {
  await connection();
  const [resolvedParams, user] = await Promise.all([
    searchParams,
    getAuthUser(),
  ]);

  const errorKey = getSingleParam(resolvedParams.error);
  const resolvedErrorMessage = errorKey
    ? FORGOT_ERROR_MESSAGES[errorKey] ?? null
    : null;

  if (user && errorKey !== "recovery_expired") {
    redirect(DEFAULT_AUTH_REDIRECT);
  }

  return <ForgotPasswordForm errorMessage={resolvedErrorMessage} />;
}

export default function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  return (
    <React.Suspense fallback={<AuthCardSkeleton />}>
      <ForgotPasswordGate searchParams={searchParams} />
    </React.Suspense>
  );
}
