import * as React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AccountDashboard } from "@/features/auth/components/account-dashboard";
import { getAccountDashboardData } from "@/features/auth/queries";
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
  const data = await getAccountDashboardData();
  if (!data) {
    redirect("/login?next=%2Faccount");
  }
  return <AccountDashboard data={data} />;
}

export default function AccountPage() {
  return (
    <React.Suspense fallback={<AccountLoading />}>
      <AccountLoader />
    </React.Suspense>
  );
}
