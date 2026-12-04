import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductBasicFields } from "../../../src/components/admin/product-fields";

describe("ProductBasicFields", () => {
  it("renders required active leaf category options with their full path", () => {
    const html = renderToStaticMarkup(
      <ProductBasicFields
        categoryOptions={[
          {
            id: "30000000-0000-4000-8000-000000000003",
            label: "เสื้อผ้า / เสื้อท่อนบน / เสื้อยืด",
          },
        ]}
      />,
    );

    expect(html).toContain('name="categoryId"');
    expect(html).toContain('value="30000000-0000-4000-8000-000000000003"');
    expect(html).toContain("เสื้อผ้า / เสื้อท่อนบน / เสื้อยืด");
    expect(html).toContain('required=""');
  });

  it("disables category selection when no active leaf category exists", () => {
    const html = renderToStaticMarkup(
      <ProductBasicFields categoryOptions={[]} />,
    );

    expect(html).toContain('name="categoryId"');
    expect(html).toContain('disabled=""');
    expect(html).toContain("ยังไม่มีหมวดหมู่ปลายทางที่เปิดใช้งาน");
  });
});
