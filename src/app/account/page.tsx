import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AccountDashboard } from "@/features/auth/components/account-dashboard";
import { getAccountDashboardData } from "@/features/auth/queries";
import AccountLoading from "./loading";

export const metadata: Metadata = {
  title: "حسابي",
  robots: {
    index: false,
    follow: false,
  },
};

interface AccountPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function AccountLoader({ searchParams }: AccountPageProps) {
  await connection();
  const [resolvedParams, data] = await Promise.all([
    searchParams,
    getAccountDashboardData(),
  ]);
  if (!data) {
    redirect("/login?next=%2Faccount");
  }
  const tabParam =
    typeof resolvedParams.tab === "string" ? resolvedParams.tab : undefined;
  const initialTab = tabParam === "owner" ? "owner" : "subscriber";

  return <AccountDashboard data={data} initialTab={initialTab} />;
}

export default function AccountPage({ searchParams }: AccountPageProps) {
  return (
    <React.Suspense fallback={<AccountLoading />}>
      <AccountLoader searchParams={searchParams} />
    </React.Suspense>
  );
}
