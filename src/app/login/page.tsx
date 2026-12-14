import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthCardSkeleton } from "@/features/auth/components/auth-page-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { DEFAULT_AUTH_REDIRECT, sanitizeAuthNextPath } from "@/features/auth/redirect";
import { getAuthUser } from "@/features/auth/session";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
  robots: {
    index: false,
    follow: false,
  },
};

const STATUS_MESSAGES: Record<string, string> = {
  password_reset:
    "تم تحديث كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.",
  email_verified:
    "تم تأكيد بريدك الإلكتروني بنجاح. يمكنك تسجيل الدخول الآن.",
};

const ERROR_MESSAGES: Record<string, string> = {
  invalid_link:
    "الرابط غير صالح أو انتهت صلاحيته. يرجى المحاولة مرة أخرى.",
};

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
}

async function LoginGate({
  searchParams,
}: {
  searchParams: LoginPageProps["searchParams"];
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

  const statusKey = getSingleParam(resolvedParams.status);
  const errorKey = getSingleParam(resolvedParams.error);
  const resolvedErrorMessage = errorKey ? ERROR_MESSAGES[errorKey] ?? null : null;

  if (user && errorKey !== "invalid_link") {
    redirect(safeNext);
  }

  return (
    <LoginForm
      nextPath={safeNext}
      statusMessage={statusKey ? STATUS_MESSAGES[statusKey] ?? null : null}
      errorMessage={resolvedErrorMessage}
    />
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <React.Suspense fallback={<AuthCardSkeleton />}>
      <LoginGate searchParams={searchParams} />
    </React.Suspense>
  );
}
