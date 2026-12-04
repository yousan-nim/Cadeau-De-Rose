import type { StaffRole, StaffStatus } from "@/modules/staff/types";

type StaffAccess = {
  role: StaffRole;
  status: StaffStatus;
};

const productManagerRoles = new Set<StaffRole>(["owner", "admin"]);

export function canManageProducts(staff: StaffAccess): boolean {
  return staff.status === "active" && productManagerRoles.has(staff.role);
}

export function canAdjustInventory(staff: StaffAccess): boolean {
  return (
    staff.status === "active" &&
    ["owner", "admin", "operations"].includes(staff.role)
  );
}

export function canManageCategories(staff: StaffAccess): boolean {
  return staff.status === "active" && staff.role !== "viewer";
}

export function canOperateOrders(staff: StaffAccess): boolean {
  return (
    staff.status === "active" &&
    ["owner", "admin", "operations"].includes(staff.role)
  );
}

export function canEditOrders(staff: StaffAccess): boolean {
  return (
    canOperateOrders(staff) ||
    (staff.status === "active" && staff.role === "support")
  );
}
