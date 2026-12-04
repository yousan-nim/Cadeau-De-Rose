import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductMediaPicker } from "../../../src/components/admin/product-media-picker";

describe("ProductMediaPicker", () => {
  it("renders a selected image preview and marks the first image as the cover", () => {
    const html = renderToStaticMarkup(
      <ProductMediaPicker
        value={[
          {
            id: "20000000-0000-4000-8000-000000000002",
            file: { name: "rose-dress.webp" } as File,
            previewUrl: "/rose-dress.webp",
            thaiAltText: "เดรสสีชมพู",
            englishAltText: "Pink dress",
          },
        ]}
        onChange={() => undefined}
        number="01"
      />,
    );

    expect(html).toContain('src="/rose-dress.webp"');
    expect(html).toContain('alt="เดรสสีชมพู"');
    expect(html).toContain("ภาพปก");
    expect(html).toContain("rose-dress.webp");
  });
});
