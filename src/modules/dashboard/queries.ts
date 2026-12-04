"use client";
import { useAdminQuery } from "@/lib/admin-api/use-admin-query";
import { adminApiRoutes } from "@/lib/http/routes";
import { parseDashboardResponse } from "./schemas";

export function useDashboard(query: string, enabled = true) {
  return useAdminQuery(
    "dashboard",
    query,
    `${adminApiRoutes.dashboard}?${query}`,
    parseDashboardResponse,
    15_000,
    enabled,
  );
}
