import "server-only";
import { parseProductDetailResponse } from "./product-detail";

import { adminApiServerFetch } from "@/lib/admin-api/server";
import { adminApiRoutes, adminCategoryRoute } from "@/lib/http/routes";

import { parseCategoryResponse, parseCategoryTreeResponse } from "./categories";
import {
  buildAdminProductListUrl,
  parseAdminProductListResponse,
} from "./product-list";
import type {
  AdminProductListQuery,
  AdminProductListResponse,
  Category,
  CategoryTreeNode,
} from "./types";

export class CatalogRepositoryError extends Error {
  constructor(
    public readonly databaseCode: string | undefined,
    message: string,
  ) {
    super(message);
    this.name = "CatalogRepositoryError";
  }
}

export async function selectAdminProduct(productId: string) {
  const response = await adminApiServerFetch(
    `${adminApiRoutes.products}/${encodeURIComponent(productId)}`,
    { method: "GET" },
  );
  if (!response.ok)
    throw new CatalogRepositoryError(
      String(response.status),
      "Unable to load product",
    );
  try {
    return parseProductDetailResponse(await response.json());
  } catch {
    throw new CatalogRepositoryError(undefined, "Invalid product response");
  }
}

export async function selectAdminProducts(
  query: AdminProductListQuery,
): Promise<AdminProductListResponse> {
  const response = await adminApiServerFetch(
    buildAdminProductListUrl(adminApiRoutes.products, query),
    { method: "GET" },
  );
  if (!response.ok) {
    throw new CatalogRepositoryError(
      String(response.status),
      "Admin API error",
    );
  }
  try {
    return parseAdminProductListResponse(await response.json());
  } catch {
    throw new CatalogRepositoryError(undefined, "Invalid Admin API response");
  }
}

export async function selectAdminCategoryTree(): Promise<CategoryTreeNode[]> {
  const response = await adminApiServerFetch(adminApiRoutes.categories);
  if (!response.ok) {
    throw new CatalogRepositoryError(
      String(response.status),
      "Admin API error",
    );
  }

  try {
    return parseCategoryTreeResponse(await response.json());
  } catch {
    throw new CatalogRepositoryError(undefined, "Invalid Admin API response");
  }
}

export async function selectAdminCategory(
  categoryId: string,
): Promise<Category> {
  const response = await adminApiServerFetch(adminCategoryRoute(categoryId));
  if (!response.ok) {
    throw new CatalogRepositoryError(
      String(response.status),
      "Admin API error",
    );
  }

  try {
    return parseCategoryResponse(await response.json());
  } catch {
    throw new CatalogRepositoryError(undefined, "Invalid Admin API response");
  }
}
