"use client";

import { adminApiRoutes } from "@/lib/http/routes";
import { useAdminQuery } from "@/lib/admin-api/use-admin-query";
import { adminStaleTime } from "@/lib/admin-api/query-cache";
import { parseProductDetailResponse } from "./product-detail";
import {
  buildAdminProductListUrl,
  parseAdminProductListResponse,
} from "./product-list";
import { parseCategoryTreeResponse } from "./categories";
import type { AdminProductListQuery } from "./types";

export function useProductQuery(productId: string, enabled = true) {
  return useAdminQuery(
    "product",
    productId,
    `${adminApiRoutes.products}/${encodeURIComponent(productId)}`,
    parseProductDetailResponse,
    adminStaleTime.product,
    enabled,
  );
}
export function useProductsQuery(query: AdminProductListQuery) {
  return useAdminQuery(
    "products",
    query,
    buildAdminProductListUrl(adminApiRoutes.products, query),
    parseAdminProductListResponse,
    adminStaleTime.products,
  );
}
export function useCategoriesQuery(enabled = true) {
  return useAdminQuery(
    "categories",
    "tree",
    adminApiRoutes.categories,
    parseCategoryTreeResponse,
    adminStaleTime.categories,
    enabled,
  );
}
