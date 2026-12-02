import { z } from "zod";

import { staffRoles, staffStatuses } from "./types";

export const staffRoleSchema = z.enum(staffRoles);
export const staffStatusSchema = z.enum(staffStatuses);

export const staffLoginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    password: z.string().min(6).max(128),
  })
  .strict();

export type StaffLoginInput = z.infer<typeof staffLoginSchema>;
