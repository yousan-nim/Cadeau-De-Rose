import { describe, expect, it } from "vitest";

import {
  buildProductMediaPath,
  productMediaMaximumBytes,
} from "../../../src/modules/catalog/media";
import { createProductSchema } from "../../../src/modules/catalog/schemas";

const productId = "11111111-1111-4111-8111-111111111111";
const categoryId = "44444444-4444-4444-8444-444444444444";
const firstMediaId = "22222222-2222-4222-8222-222222222222";
const secondMediaId = "33333333-3333-4333-8333-333333333333";

const validProduct = {
  productId,
  categoryId,
  productCode: "CDR-DRESS-001",
  internalName: "Rose silk dress",
  productType: "dress",
  status: "draft",
  sku: "CDR-DRESS-001-ONE",
  priceBaht: "1290.50",
  thai: {
    name: "เดรสผ้าไหมโรส",
    slug: "rose-silk-dress-th",
    shortDescription: "เดรสผ้าไหมทรงเรียบหรู",
    description: "เดรสสำหรับโอกาสพิเศษ ตัดเย็บอย่างประณีต",
  },
  english: {
    name: "Rose Silk Dress",
    slug: "rose-silk-dress",
    shortDescription: "An understated silk dress",
    description: "A carefully tailored dress for special occasions.",
  },
  media: [
    {
      id: firstMediaId,
      storagePath: `products/${productId}/${firstMediaId}.webp`,
      mimeType: "image/webp",
      fileSize: 350_000,
      width: 1200,
      height: 1600,
      thaiAltText: "เดรสผ้าไหมสีชมพู มุมด้านหน้า",
      englishAltText: "Pink silk dress, front view",
    },
    {
      id: secondMediaId,
      storagePath: `products/${productId}/${secondMediaId}.jpg`,
      mimeType: "image/jpeg",
      fileSize: 420_000,
      width: 1200,
      height: 1600,
      thaiAltText: "รายละเอียดเนื้อผ้าไหม",
      englishAltText: "Silk fabric detail",
    },
  ],
};

describe("createProductSchema", () => {
  it("accepts Thai slugs containing vowels and tone marks", () => {
    expect(
      createProductSchema.safeParse({
        ...validProduct,
        thai: { ...validProduct.thai, slug: "เสื้อยืดคลาสสิก" },
      }).success,
    ).toBe(true);
  });

  it("allows a draft without images but requires images for publication", () => {
    expect(
      createProductSchema.safeParse({ ...validProduct, media: [] }).success,
    ).toBe(true);
    expect(
      createProductSchema.safeParse({
        ...validProduct,
        status: "active",
        media: [],
      }).success,
    ).toBe(false);
  });

  it.each(["thai", "english"] as const)(
    "requires %s description for publication",
    (locale) => {
      expect(
        createProductSchema.safeParse({
          ...validProduct,
          status: "active",
          [locale]: { ...validProduct[locale], description: " " },
        }).success,
      ).toBe(false);
    },
  );

  it("accepts a complete bilingual draft product", () => {
    const result = createProductSchema.safeParse(validProduct);

    expect(result.success).toBe(true);
  });

  it("requires both Thai and English product content", () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      english: undefined,
    });

    expect(result.success).toBe(false);
  });

  it("requires a category UUID", () => {
    const withoutCategory = { ...validProduct } as Record<string, unknown>;
    delete withoutCategory.categoryId;

    expect(createProductSchema.safeParse(withoutCategory).success).toBe(false);
    expect(
      createProductSchema.safeParse({
        ...validProduct,
        categoryId: "not-a-uuid",
      }).success,
    ).toBe(false);
  });

  it("accepts multiple product images", () => {
    const result = createProductSchema.safeParse(validProduct);

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.media).toHaveLength(2);
  });

  it("rejects an image path that belongs to another product", () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      media: [
        {
          ...validProduct.media[0],
          storagePath:
            "products/99999999-9999-4999-8999-999999999999/22222222-2222-4222-8222-222222222222.webp",
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("rejects more than ten product images", () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      media: Array.from({ length: 11 }, (_, index) => {
        const id = `22222222-2222-4222-8222-${String(index).padStart(12, "0")}`;
        return {
          ...validProduct.media[0],
          id,
          storagePath: `products/${productId}/${id}.webp`,
        };
      }),
    });

    expect(result.success).toBe(false);
  });

  it("rejects oversized and unsupported image files", () => {
    const oversized = createProductSchema.safeParse({
      ...validProduct,
      media: [
        {
          ...validProduct.media[0],
          fileSize: productMediaMaximumBytes + 1,
        },
      ],
    });
    const unsupported = createProductSchema.safeParse({
      ...validProduct,
      media: [
        {
          ...validProduct.media[0],
          mimeType: "image/gif",
        },
      ],
    });

    expect(oversized.success).toBe(false);
    expect(unsupported.success).toBe(false);
  });

  it.each(["-10", "12.345", "free"])(
    "rejects invalid price %s",
    (priceBaht) => {
      const result = createProductSchema.safeParse({
        ...validProduct,
        priceBaht,
      });

      expect(result.success).toBe(false);
    },
  );
});

describe("product media paths", () => {
  it.each([
    ["image/jpeg", "jpg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
  ] as const)("builds an immutable path for %s", (mimeType, extension) => {
    expect(buildProductMediaPath(productId, firstMediaId, mimeType)).toBe(
      `products/${productId}/${firstMediaId}.${extension}`,
    );
  });
});
