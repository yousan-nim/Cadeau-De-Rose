import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductListTable } from "../../../src/components/admin/product-list-table";
import type { AdminProductListItem } from "../../../src/modules/catalog/types";
import { QueryClientProvider } from "@tanstack/react-query";
import { createAdminQueryClient } from "../../../src/lib/admin-api/query-cache";

function renderTable(products: AdminProductListItem[]) {
  return renderToStaticMarkup(
    <QueryClientProvider client={createAdminQueryClient()}>
      <ProductListTable products={products} />
    </QueryClientProvider>,
  );
}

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
    const html = renderTable([product]);

    expect(html).toContain("Classic Dress");
    expect(html).toContain("CDR-001");
    expect(html).toContain("ยังไม่มี SKU");
    expect(html).toContain("ยังไม่กำหนดราคา");
  });

  it("converts a satang amount to Thai baht", () => {
    const html = renderTable([
      {
        ...product,
        firstSku: "CDR-001-RED-S",
        minimumPriceAmount: 129000,
        sku: "CDR-001-RED-S",
        priceAmount: 129000,
        variantCount: 2,
      },
    ]);

    expect(html).toContain("CDR-001-RED-S");
    expect(html).toContain("1,290");
    expect(html).toContain("จำนวน Variants");
    expect(html).toContain("<strong>2</strong> SKU");
  });

  it("shows the primary image beside the product name", () => {
    const html = renderTable([
      { ...product, primaryImageUrl: "https://demo.supabase.co/product.webp" },
    ]);
    expect(html).toContain('src="https://demo.supabase.co/product.webp"');
    expect(html).toContain('alt="Classic Dress"');
    expect(html).toContain('class="inventory-product-cell"');
  });
});
