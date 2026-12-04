import { z } from "zod";
import { inventorySummarySchema } from "./inventory-summary";

const translation = z.object({
  name: z.string(),
  slug: z.string(),
  shortDescription: z.string(),
  description: z.string(),
});
const optionTranslation = z.object({ locale: z.string(), name: z.string() });
const optionValue = z.object({
  id: z.uuid(),
  code: z.string(),
  position: z.number(),
  colorHex: z.string().nullable().optional(),
  translations: z.array(optionTranslation),
});
const option = z.object({
  id: z.uuid(),
  code: z.string(),
  displayType: z.string(),
  position: z.number(),
  translations: z.array(optionTranslation),
  values: z.array(optionValue),
});
const variant = z.object({
  inventory: inventorySummarySchema.optional(),
  id: z.uuid(),
  sku: z.string(),
  barcode: z.string().nullable().optional(),
  status: z.string(),
  priceAmount: z.number().nullable(),
  compareAtAmount: z.number().nullable().optional(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  weightGrams: z.number().nullable().optional(),
  requiresShipping: z.boolean(),
  position: z.number(),
  optionValueIds: z.array(z.uuid()),
  mediaIds: z.array(z.uuid()),
  updatedAt: z.iso.datetime({ offset: true }).optional(),
});
const media = z.object({
  id: z.uuid(),
  storagePath: z.string().optional(),
  url: z.string().nullable().optional(),
  publicUrl: z.string().nullable().optional(),
  thaiAltText: z.string().nullable().optional(),
  englishAltText: z.string().nullable().optional(),
});
export const productDetailSchema = z.object({
  inventory: inventorySummarySchema.optional(),
  id: z.uuid(),
  productCode: z.string(),
  internalName: z.string(),
  productType: z.string().nullable(),
  status: z.enum(["draft", "active", "archived"]),
  searchable: z.boolean(),
  categoryId: z.uuid().nullable().optional(),
  brandId: z.uuid().nullable().optional(),
  sizeGuideId: z.uuid().nullable().optional(),
  publishedAt: z.string().nullable(),
  unpublishedAt: z.string().nullable(),
  additionalCategoryIds: z.array(z.uuid()),
  collectionIds: z.array(z.uuid()).optional(),
  tagIds: z.array(z.uuid()),
  thai: translation.nullable(),
  english: translation.nullable(),
  options: z.array(option),
  variants: z.array(variant),
  media: z.array(media),
  clothingDetails: z.record(z.string(), z.unknown()).nullable().optional(),
  shipping: z.record(z.string(), z.unknown()).nullable().optional(),
  sales: z.record(z.string(), z.unknown()).nullable().optional(),
  createdAt: z.iso.datetime({ offset: true }).optional(),
  updatedAt: z.iso.datetime({ offset: true }).optional(),
  createdBy: z.string().nullable().optional(),
  updatedBy: z.string().nullable().optional(),
  version: z.number().optional(),
});
export type ProductDetail = z.infer<typeof productDetailSchema>;

export function parseProductDetailResponse(value: unknown) {
  return z.object({ data: productDetailSchema }).parse(value).data;
}

export function variantOptionLabel(product: ProductDetail, valueIds: string[]) {
  const values = new Map(
    product.options.flatMap((item) =>
      item.values.map((value) => [value.id, value] as const),
    ),
  );
  return (
    valueIds
      .map((id) => {
        const value = values.get(id);
        return (
          value?.translations.find((item) => item.locale === "th")?.name ??
          value?.translations.find((item) => item.locale === "en")?.name ??
          value?.code ??
          "ไม่พบชื่อตัวเลือก"
        );
      })
      .join(" / ") || "ค่าเริ่มต้น"
  );
}

export function productMediaUrl(
  item: ProductDetail["media"][number],
  storageBaseUrl?: string,
) {
  const storageUrl =
    storageBaseUrl &&
    item.storagePath &&
    /^products\/[0-9a-f-]+\/[0-9a-f-]+\.(?:jpg|jpeg|png|webp)$/i.test(
      item.storagePath,
    )
      ? `${storageBaseUrl.replace(/\/$/, "")}/storage/v1/object/public/product-media/${item.storagePath}`
      : null;
  const value = item.url ?? item.publicUrl ?? storageUrl;
  if (!value) return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}
