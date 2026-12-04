import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProductStock } from "../../../src/components/admin/product-stock";
import { inventorySummarySchema } from "../../../src/modules/catalog/inventory-summary";

describe("product stock", () => {
  it("preserves null quantities and does not display them as zero", () => {
    const inventory = inventorySummarySchema.parse({
      quantityOnHand: null,
      quantityReserved: null,
      quantityAvailable: null,
      trackedItemCount: 0,
      untrackedItemCount: 1,
    });
    const html = renderToStaticMarkup(<ProductStock inventory={inventory} />);
    expect(html).toContain("ไม่มีข้อมูลสต็อก");
    expect(html).not.toContain("0 ชิ้น");
  });
  it("shows genuine zero and marks mixed tracking totals", () => {
    const inventory = inventorySummarySchema.parse({
      quantityOnHand: 20,
      quantityReserved: 20,
      quantityAvailable: 0,
      trackedItemCount: 1,
      untrackedItemCount: 1,
    });
    const html = renderToStaticMarkup(<ProductStock inventory={inventory} />);
    expect(html).toContain("0 ชิ้น");
    expect(html).toContain("20 ชิ้น");
    expect(html).toContain("ยอดเฉพาะรายการที่ติดตามสต็อก");
  });
});
