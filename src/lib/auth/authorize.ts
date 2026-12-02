import type { StaffRole, StaffStatus } from "@/modules/staff/types";

type StaffAccess = {
  role: StaffRole;
  status: StaffStatus;
};

const productManagerRoles = new Set<StaffRole>(["owner", "admin"]);

export function canManageProducts(staff: StaffAccess): boolean {
  return staff.status === "active" && productManagerRoles.has(staff.role);
}
