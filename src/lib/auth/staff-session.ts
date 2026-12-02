import "server-only";

import { adminApiServerFetch } from "@/lib/admin-api/server";
import { adminApiRoutes } from "@/lib/http/routes";
import type { StaffProfile } from "@/modules/staff/types";

export async function getCurrentStaff(): Promise<StaffProfile | null> {
  try {
    const response = await adminApiServerFetch(adminApiRoutes.session);
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: StaffProfile };
    return body.data?.status === "active" ? body.data : null;
  } catch {
    return null;
  }
}
