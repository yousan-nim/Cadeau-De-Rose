import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentStaff } from "@/lib/auth/staff-session";

export default async function AdminWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  return <AdminShell staff={staff}>{children}</AdminShell>;
}
