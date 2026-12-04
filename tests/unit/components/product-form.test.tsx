import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { ProductForm } from "../../../src/components/admin/product-form";
import { QueryClientProvider } from "@tanstack/react-query";
import { createAdminQueryClient } from "../../../src/lib/admin-api/query-cache";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("ProductForm", () => {
  it("places the media picker first in a two-column product layout", () => {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={createAdminQueryClient()}>
        <ProductForm
          categoryOptions={[
            {
              id: "30000000-0000-4000-8000-000000000003",
              label: "เสื้อผ้า / เสื้อท่อนบน / เสื้อยืด",
            },
          ]}
        />
      </QueryClientProvider>,
    );

    expect(html).toContain('class="product-form-layout"');
    expect(html.indexOf('id="product-media-heading"')).toBeLessThan(
      html.indexOf('id="product-basic-heading"'),
    );
  });
});
