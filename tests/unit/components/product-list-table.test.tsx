import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductListTable } from "../../../src/components/admin/product-list-table";
import type { AdminProductListItem } from "../../../src/modules/catalog/types";

const product: AdminProductListItem = {
  id: "10000000-0000-4000-8000-000000000001",
  productCode: "CDR-001",
  internalName: "Classic Dress",
  status: "draft",
  primaryImageUrl: null,
  variantCount: 0,
  firstSku: null,
  minimumPriceAmount: null,
  sku: null,
  priceAmount: null,
  currency: "THB",
  updatedAt: "2026-12-04T08:30:00Z",
};

describe("ProductListTable", () => {
  it("renders a product even when it does not have a variant or price", () => {
    const html = renderToStaticMarkup(
      <ProductListTable products={[product]} />,
    );

    expect(html).toContain("Classic Dress");
    expect(html).toContain("CDR-001");
    expect(html).toContain("ยังไม่มี SKU");
    expect(html).toContain("ยังไม่กำหนดราคา");
  });

  it("converts a satang amount to Thai baht", () => {
    const html = renderToStaticMarkup(
      <ProductListTable
        products={[
          {
            ...product,
            firstSku: "CDR-001-RED-S",
            minimumPriceAmount: 129000,
            sku: "CDR-001-RED-S",
            priceAmount: 129000,
            variantCount: 2,
          },
        ]}
      />,
    );

    expect(html).toContain("CDR-001-RED-S");
    expect(html).toContain("1,290");
    expect(html).toContain("จำนวน Variants");
    expect(html).toContain("<strong>2</strong> SKU");
  });
});
