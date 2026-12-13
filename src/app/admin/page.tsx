import * as React from "react";
import { connection } from "next/server";
import { requireAdminSession } from "@/features/admin/auth";
import { AdminDashboardShell } from "@/features/admin/components/admin-dashboard-shell";
import { AdminDashboardSkeleton } from "@/features/admin/components/admin-dashboard-skeleton";
import { getAdminDashboardPayload } from "@/features/admin/queries";

async function AdminDashboardLoader() {
  await connection();
  await requireAdminSession();
  const data = await getAdminDashboardPayload();
  return <AdminDashboardShell initialData={data} />;
}

export default function AdminPage() {
  return (
    <React.Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminDashboardLoader />
    </React.Suspense>
  );
}
