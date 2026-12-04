import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProductDetailView } from "../../../src/components/admin/product-detail-view";
import {
  parseProductDetailResponse,
  variantOptionLabel,
  productMediaUrl,
} from "../../../src/modules/catalog/product-detail";

const id = "cd500000-0000-4000-8000-000000000010";
const valueId = "cd520000-0000-4000-8000-000000001001";
const response = {
  data: {
    id,
    productCode: "DEMO-CDR-010",
    internalName: "[DEMO] Midi Skirt",
    productType: "skirt",
    status: "draft",
    searchable: false,
    publishedAt: null,
    unpublishedAt: null,
    additionalCategoryIds: [],
    tagIds: [],
    media: [],
    thai: {
      name: "กระโปรงมิดิ",
      slug: "demo-midi-skirt-th",
      shortDescription: "ตัวอย่าง",
      description: "กระโปรง 5 ไซซ์",
    },
    english: {
      name: "Midi Skirt",
      slug: "demo-midi-skirt",
      shortDescription: "Demo",
      description: "Five sizes",
    },
    updatedAt: "2026-12-04T08:30:00Z",
    options: [
      {
        id,
        code: "size",
        displayType: "text",
        position: 0,
        translations: [{ locale: "th", name: "ไซซ์" }],
        values: [
          {
            id: valueId,
            code: "s",
            position: 0,
            translations: [{ locale: "th", name: "S" }],
          },
        ],
      },
    ],
    variants: Array.from({ length: 5 }, (_, i) => ({
      id,
      sku: `DEMO-CDR-010-${i}`,
      status: "active",
      priceAmount: 99000,
      compareAtAmount: 119000,
      currency: "THB",
      requiresShipping: true,
      position: i,
      optionValueIds: [valueId],
      mediaIds: [],
    })),
  },
};

describe("product detail", () => {
  it("resolves public storage images without accepting traversal paths", () => {
    const media = { id, storagePath: `products/${id}/${valueId}.webp` };
    expect(productMediaUrl(media, "https://demo.supabase.co")).toBe(
      `https://demo.supabase.co/storage/v1/object/public/product-media/${media.storagePath}`,
    );
    expect(
      productMediaUrl(
        { ...media, storagePath: "products/../private.webp" },
        "https://demo.supabase.co",
      ),
    ).toBeNull();
    expect(productMediaUrl(media)).toBeNull();
  });
  it("uses API totals independently from individual variant balances", () => {
    const inventory = {
      quantityOnHand: 100,
      quantityReserved: 0,
      quantityAvailable: 100,
      trackedItemCount: 5,
      untrackedItemCount: 0,
    };
    const product = parseProductDetailResponse({
      data: {
        ...response.data,
        inventory,
        variants: [
          {
            ...response.data.variants[0],
            inventory: {
              ...inventory,
              quantityOnHand: 20,
              quantityAvailable: 20,
              trackedItemCount: 1,
            },
          },
        ],
      },
    });
    expect(product.inventory?.quantityAvailable).toBe(100);
    expect(product.variants[0]?.inventory?.quantityAvailable).toBe(20);
    const html = renderToStaticMarkup(<ProductDetailView product={product} />);
    expect(html).toContain("100 ชิ้น");
    expect(html).toContain("20 ชิ้น");
  });
  it("renders reference names instead of UUIDs and does not invent missing names", () => {
    const categoryId = "52aefeac-e0f8-4056-8e78-b1070b4be5db";
    const brandId = "f84c0fd3-991f-4311-adc4-cf24cd1f9af3";
    const product = {
      ...parseProductDetailResponse(response),
      categoryId,
      brandId,
      sizeGuideId: brandId,
      collectionIds: [brandId],
    };
    const html = renderToStaticMarkup(
      <ProductDetailView
        product={product}
        referenceNames={{ [categoryId]: "เสื้อผ้า" }}
      />,
    );
    expect(html).toContain("เสื้อผ้า");
    expect(html).toContain("ยังไม่มีข้อมูลชื่อ");
    expect(html).not.toContain(categoryId);
    expect(html).not.toContain(brandId);
  });
  it("preserves all variants and concurrency timestamps", () => {
    const product = parseProductDetailResponse(response);
    expect(product.variants).toHaveLength(5);
    expect(product.updatedAt).toBe(response.data.updatedAt);
    expect(variantOptionLabel(product, [valueId])).toBe("S");
  });
  it("renders bilingual content and prices in baht", () => {
    const html = renderToStaticMarkup(
      <ProductDetailView product={parseProductDetailResponse(response)} />,
    );
    expect(html).toContain("กระโปรงมิดิ");
    expect(html).toContain("Midi Skirt");
    expect(html).toContain("990.00");
    expect(html).toContain("DEMO-CDR-010-4");
    expect(html).toContain("ดูประวัติสต็อก");
    expect(html).toContain("ยังไม่มีรูปสินค้า");
  });
  it("rejects malformed product data", () => {
    expect(() => parseProductDetailResponse({ data: { id } })).toThrow();
  });
});
