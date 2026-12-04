import { describe, expect, it } from "vitest";
import {
  adjustmentSchema,
  inventoryListSchema,
} from "../../../src/modules/inventory/schemas";
import { canAdjustInventory } from "../../../src/lib/auth/authorize";
import { staffRoles } from "../../../src/modules/staff/types";

const id = "50000000-0000-4000-8000-000000000001";
describe("inventory contract", () => {
  it.each([0, 1.5, 2147483648, -2147483649])(
    "rejects invalid adjustment %s",
    (quantityDelta) => {
      expect(
        adjustmentSchema.safeParse({
          locationId: id,
          quantityDelta,
          reason: "count",
          reference: null,
        }).success,
      ).toBe(false);
    },
  );
  it("normalizes the adjustment reason while preserving signed delta", () => {
    expect(
      adjustmentSchema.parse({
        locationId: id,
        quantityDelta: -2,
        reason: " สินค้าชำรุด ",
        reference: null,
      }),
    ).toEqual({
      locationId: id,
      quantityDelta: -2,
      reason: "สินค้าชำรุด",
      reference: null,
    });
  });
  it("rejects whitespace reasons and extra body fields", () => {
    expect(
      adjustmentSchema.safeParse({
        locationId: id,
        quantityDelta: 2,
        reason: " ",
        reference: null,
      }).success,
    ).toBe(false);
    expect(
      adjustmentSchema.safeParse({
        locationId: id,
        quantityDelta: 2,
        reason: "count",
        reference: null,
        quantityOnHand: 40,
      }).success,
    ).toBe(false);
  });
  it.each(staffRoles)(
    "permits adjustment only for management and operations: %s",
    (role) => {
      expect(canAdjustInventory({ role, status: "active" })).toBe(
        ["owner", "admin", "operations"].includes(role),
      );
      expect(canAdjustInventory({ role, status: "suspended" })).toBe(false);
    },
  );
  it("preserves untracked null balances and SKU/location row count", () => {
    const result = inventoryListSchema.parse({
      data: [
        {
          id,
          variantId: id,
          productId: id,
          locationId: id,
          sku: "CDR-001-S",
          locationName: "Bangkok",
          quantityOnHand: null,
          quantityReserved: null,
          quantityAvailable: null,
          trackInventory: false,
          allowBackorder: false,
          lowStockThreshold: 5,
          isLowStock: false,
          updatedAt: "2026-12-04T08:00:00Z",
        },
      ],
      meta: {
        pagination: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 },
      },
      links: { self: "/inventory", next: null, previous: null },
    });
    expect(result.data[0]?.quantityAvailable).toBeNull();
    expect(result.meta.pagination.totalItems).toBe(1);
  });
});
