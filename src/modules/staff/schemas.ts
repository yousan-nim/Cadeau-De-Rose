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

export const staffLoginResponseSchema = z.object({
  data: z.object({
    displayName: z.string().min(1),
    role: staffRoleSchema,
  }),
});

export type StaffLoginInput = z.infer<typeof staffLoginSchema>;
export type StaffLoginResponse = z.infer<typeof staffLoginResponseSchema>;
