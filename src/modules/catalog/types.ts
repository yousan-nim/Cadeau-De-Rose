export const productStatuses = ["draft", "active"] as const;

export type ProductStatus = (typeof productStatuses)[number];

export type ProductTranslationInput = {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
};

export type ProductMediaInput = {
  id: string;
  storagePath: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  fileSize: number;
  width: number;
  height: number;
  thaiAltText: string;
  englishAltText: string;
};

export type CreateProductRecord = {
  productId: string;
  productCode: string;
  internalName: string;
  productType: string;
  status: ProductStatus;
  sku: string;
  priceAmount: number;
  thai: ProductTranslationInput;
  english: ProductTranslationInput;
  media: ProductMediaInput[];
};

export type AdminProductListItem = {
  id: string;
  productCode: string;
  internalName: string;
  status: ProductStatus | "archived";
  sku: string;
  priceAmount: number;
  currency: string;
  updatedAt: string;
};
