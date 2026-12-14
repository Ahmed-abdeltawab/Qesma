import * as React from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { AccountDashboard } from "@/features/auth/components/account-dashboard";
import { getAccountDashboardData } from "@/features/auth/queries";
import { requireAuthUser } from "@/features/auth/session";
import AccountLoading from "./loading";

export const metadata: Metadata = {
  title: "حسابي واشتراكاتي",
  robots: {
    index: false,
    follow: false,
  },
};

async function AccountLoader() {
  await connection();
  await requireAuthUser("/account");
  const data = await getAccountDashboardData();
  return <AccountDashboard data={data} />;
}

export default function AccountPage() {
  return (
    <React.Suspense fallback={<AccountLoading />}>
      <AccountLoader />
    </React.Suspense>
  );
}
