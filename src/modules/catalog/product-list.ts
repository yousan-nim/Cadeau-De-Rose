import { z } from "zod";
import { inventorySummarySchema } from "./inventory-summary";

import {
  productListSortFields,
  type AdminProductListQuery,
  type AdminProductListResponse,
} from "./types";

export type ProductListSearchParams = Record<
  string,
  string | string[] | undefined
>;

const productListItemSchema = z.object({
  inventory: inventorySummarySchema.optional(),
  id: z.uuid(),
  productCode: z.string(),
  internalName: z.string(),
  status: z.enum(["draft", "active", "archived"]),
  primaryImageUrl: z.string().min(1).nullable(),
  variantCount: z.number().int().nonnegative(),
  firstSku: z.string().nullable(),
  minimumPriceAmount: z.number().int().nonnegative().nullable(),
  sku: z.string().nullable(),
  priceAmount: z.number().int().nonnegative().nullable(),
  currency: z.string().length(3),
  updatedAt: z.iso.datetime({ offset: true }),
});

const adminProductListResponseSchema: z.ZodType<AdminProductListResponse> =
  z.object({
    data: z.array(productListItemSchema),
    meta: z.object({
      pagination: z.object({
        page: z.number().int().min(1),
        pageSize: z.number().int().min(1).max(100),
        totalItems: z.number().int().nonnegative(),
        totalPages: z.number().int().nonnegative(),
      }),
    }),
    links: z.object({
      self: z.string(),
      next: z.string().nullable(),
      previous: z.string().nullable(),
    }),
  });

const supportedStatuses = new Set(["draft", "active", "archived"]);
const supportedSortFields = new Set<string>(productListSortFields);
const supportedSortOrders = new Set(["asc", "desc"]);
const rfc3339 = z.iso.datetime({ offset: true });

function singleValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function boundedInteger(
  value: string | undefined,
  minimum: number,
  maximum: number,
  fallback: number,
) {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return parsed >= minimum && parsed <= maximum ? parsed : fallback;
}

function optionalText(value: string | undefined, maximum: number) {
  const normalized = value?.trim();
  return normalized && normalized.length <= maximum ? normalized : undefined;
}

function optionalRfc3339(value: string | undefined) {
  const normalized = value?.trim();
  return normalized && rfc3339.safeParse(normalized).success
    ? normalized
    : undefined;
}

export function normalizeProductListQuery(
  searchParams: ProductListSearchParams,
): AdminProductListQuery {
  const status = singleValue(searchParams.status);
  const sortBy = singleValue(searchParams.sortBy);
  const sortOrder = singleValue(searchParams.sortOrder);
  const updatedFrom = optionalRfc3339(singleValue(searchParams.updatedFrom));
  const updatedTo = optionalRfc3339(singleValue(searchParams.updatedTo));
  const validRange =
    !updatedFrom ||
    !updatedTo ||
    Date.parse(updatedFrom) <= Date.parse(updatedTo);

  return {
    page: boundedInteger(singleValue(searchParams.page), 1, 1_000_000, 1),
    pageSize: boundedInteger(singleValue(searchParams.pageSize), 1, 100, 20),
    ...(optionalText(singleValue(searchParams.search), 200)
      ? { search: optionalText(singleValue(searchParams.search), 200) }
      : {}),
    ...(status && supportedStatuses.has(status)
      ? { status: status as AdminProductListQuery["status"] }
      : {}),
    ...(optionalText(singleValue(searchParams.productType), 100)
      ? {
          productType: optionalText(singleValue(searchParams.productType), 100),
        }
      : {}),
    ...(validRange && updatedFrom ? { updatedFrom } : {}),
    ...(validRange && updatedTo ? { updatedTo } : {}),
    sortBy:
      sortBy && supportedSortFields.has(sortBy)
        ? (sortBy as AdminProductListQuery["sortBy"])
        : "createdAt",
    sortOrder:
      sortOrder && supportedSortOrders.has(sortOrder)
        ? (sortOrder as AdminProductListQuery["sortOrder"])
        : "desc",
  };
}

function productListQueryParams(
  query: AdminProductListQuery,
  page = query.page,
) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("pageSize", String(query.pageSize));
  if (query.search) params.set("search", query.search);
  if (query.status) params.set("status", query.status);
  if (query.productType) params.set("productType", query.productType);
  if (query.updatedFrom) params.set("updatedFrom", query.updatedFrom);
  if (query.updatedTo) params.set("updatedTo", query.updatedTo);
  params.set("sortBy", query.sortBy);
  params.set("sortOrder", query.sortOrder);
  return params;
}

export function buildAdminProductListUrl(
  endpoint: string,
  query: AdminProductListQuery,
) {
  return `${endpoint}?${productListQueryParams(query)}`;
}

export function productListPagePath(
  query: AdminProductListQuery,
  page: number,
) {
  return `/admin/products?${productListQueryParams(query, page)}`;
}

export function parseAdminProductListResponse(value: unknown) {
  return adminProductListResponseSchema.parse(value);
}
