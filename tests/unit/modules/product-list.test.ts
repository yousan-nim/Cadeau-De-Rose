import { describe, expect, it } from "vitest";

import {
  buildAdminProductListUrl,
  normalizeProductListQuery,
  parseAdminProductListResponse,
  productListPagePath,
} from "../../../src/modules/catalog/product-list";

const response = {
  data: [
    {
      id: "10000000-0000-4000-8000-000000000001",
      productCode: "CDR-001",
      internalName: "Classic Dress",
      status: "draft",
      primaryImageUrl: null,
      variantCount: 2,
      firstSku: "CDR-001-RED-S",
      minimumPriceAmount: 129000,
      sku: "CDR-001-RED-S",
      priceAmount: 129000,
      currency: "THB",
      updatedAt: "2026-12-04T08:30:00Z",
    },
  ],
  meta: {
    pagination: {
      page: 1,
      pageSize: 20,
      totalItems: 1,
      totalPages: 1,
    },
  },
  links: {
    self: "/api/v1/admin/products?page=1&pageSize=20",
    next: null,
    previous: null,
  },
};

describe("admin product list contract", () => {
  it("preserves stock balances returned by the list API", () => {
    const inventory = {
      quantityOnHand: 100,
      quantityReserved: 5,
      quantityAvailable: 95,
      trackedItemCount: 5,
      untrackedItemCount: 0,
    };
    const parsed = parseAdminProductListResponse({
      ...response,
      data: [{ ...response.data[0], inventory }],
    });
    expect(parsed.data[0]?.inventory).toEqual(inventory);
  });
  it("keeps product rows inside the paginated response envelope", () => {
    const result = parseAdminProductListResponse(response);

    expect(result.data).toHaveLength(1);
    expect(result.data[0]?.productCode).toBe("CDR-001");
    expect(result.meta.pagination.totalItems).toBe(1);
  });

  it("accepts products without a variant, SKU, price, or primary image", () => {
    const withoutVariant = structuredClone(response);
    withoutVariant.data[0]!.primaryImageUrl = null;
    withoutVariant.data[0]!.variantCount = 0;
    withoutVariant.data[0]!.firstSku = null as never;
    withoutVariant.data[0]!.minimumPriceAmount = null as never;
    withoutVariant.data[0]!.sku = null as never;
    withoutVariant.data[0]!.priceAmount = null as never;

    const result = parseAdminProductListResponse(withoutVariant);

    expect(result.data[0]?.firstSku).toBeNull();
    expect(result.data[0]?.minimumPriceAmount).toBeNull();
  });

  it("rejects a response that omits pagination metadata", () => {
    const invalid = structuredClone(response) as Record<string, unknown>;
    delete invalid.meta;

    expect(() => parseAdminProductListResponse(invalid)).toThrow();
  });
});

describe("admin product list query", () => {
  it("normalizes supported filters and safe defaults", () => {
    const query = normalizeProductListQuery({
      page: "2",
      pageSize: "50",
      search: "  CDR-001  ",
      status: "draft",
      productType: " dress ",
      sortBy: "updatedAt",
      sortOrder: "asc",
    });

    expect(query).toEqual({
      page: 2,
      pageSize: 50,
      search: "CDR-001",
      status: "draft",
      productType: "dress",
      sortBy: "updatedAt",
      sortOrder: "asc",
    });
  });

  it("does not forward duplicate or unsupported query values", () => {
    const query = normalizeProductListQuery({
      page: ["1", "2"],
      pageSize: "200",
      status: "deleted",
      sortBy: "price",
      sortOrder: "up",
      unsupported: "value",
    });

    expect(query).toEqual({
      page: 1,
      pageSize: 20,
      sortBy: "createdAt",
      sortOrder: "desc",
    });
  });

  it("builds a GET URL using only query parameters", () => {
    const query = normalizeProductListQuery({
      page: "1",
      pageSize: "20",
      status: "draft",
      sortBy: "createdAt",
      sortOrder: "desc",
    });

    expect(
      buildAdminProductListUrl(
        "http://localhost:4001/api/v1/admin/products",
        query,
      ),
    ).toBe(
      "http://localhost:4001/api/v1/admin/products?page=1&pageSize=20&status=draft&sortBy=createdAt&sortOrder=desc",
    );
  });

  it("builds frontend pagination links without using API links", () => {
    const query = normalizeProductListQuery({
      page: "1",
      search: "rose dress",
      status: "active",
    });

    expect(productListPagePath(query, 2)).toBe(
      "/admin/products?page=2&pageSize=20&search=rose+dress&status=active&sortBy=createdAt&sortOrder=desc",
    );
  });
});
