export const staffRoles = [
  "owner",
  "admin",
  "operations",
  "support",
  "marketing",
  "viewer",
] as const;

export const staffStatuses = ["invited", "active", "suspended"] as const;

export type StaffRole = (typeof staffRoles)[number];
export type StaffStatus = (typeof staffStatuses)[number];

export type StaffProfile = {
  userId: string;
  displayName: string;
  role: StaffRole;
  status: StaffStatus;
};
