import { redirect } from "next/navigation";
import { DashboardContent } from "@/components/admin/dashboard/dashboard-content";
import { dashboardQueryFromParams } from "@/modules/dashboard/query";

import { getCurrentStaff } from "@/lib/auth/staff-session";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");

  return (
    <DashboardContent
      query={dashboardQueryFromParams(await searchParams)}
      displayName={staff.displayName}
    />
  );
}
