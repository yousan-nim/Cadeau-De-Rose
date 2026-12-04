import "server-only";
import { cache } from "react";

import { adminApiServerFetch } from "@/lib/admin-api/server";
import { adminApiRoutes } from "@/lib/http/routes";
import type { StaffProfile } from "@/modules/staff/types";

// Deduplicate checks within one server render; this is not a cross-request session cache.
export const getCurrentStaff = cache(async (): Promise<StaffProfile | null> => {
  try {
    const response = await adminApiServerFetch(adminApiRoutes.session);
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: StaffProfile };
    return body.data?.status === "active" ? body.data : null;
  } catch {
    return null;
  }
});
