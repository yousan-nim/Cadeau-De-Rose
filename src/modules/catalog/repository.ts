import "server-only";

import { adminApiServerFetch } from "@/lib/admin-api/server";
import { adminApiRoutes } from "@/lib/http/routes";

import type { AdminProductListItem } from "./types";

export class CatalogRepositoryError extends Error {
  constructor(
    public readonly databaseCode: string | undefined,
    message: string,
  ) {
    super(message);
    this.name = "CatalogRepositoryError";
  }
}

export async function selectAdminProducts(): Promise<AdminProductListItem[]> {
  const response = await adminApiServerFetch(adminApiRoutes.products);
  if (!response.ok) {
    throw new CatalogRepositoryError(String(response.status), "Admin API error");
  }
  const body = (await response.json()) as { data?: AdminProductListItem[] };
  if (!Array.isArray(body.data)) {
    throw new CatalogRepositoryError(undefined, "Invalid Admin API response");
  }
  return body.data;
}
