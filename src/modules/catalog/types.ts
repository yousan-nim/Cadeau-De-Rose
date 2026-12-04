import type { InventorySummary } from "./inventory-summary";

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
  categoryId: string;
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
  inventory?: InventorySummary;
  id: string;
  productCode: string;
  internalName: string;
  status: ProductStatus | "archived";
  primaryImageUrl: string | null;
  variantCount: number;
  firstSku: string | null;
  minimumPriceAmount: number | null;
  sku: string | null;
  priceAmount: number | null;
  currency: string;
  updatedAt: string;
};

export const productListSortFields = [
  "createdAt",
  "updatedAt",
  "productCode",
  "internalName",
  "status",
] as const;

export type ProductListSortField = (typeof productListSortFields)[number];
export type ProductListSortOrder = "asc" | "desc";

export type AdminProductListQuery = {
  page: number;
  pageSize: number;
  search?: string;
  status?: ProductStatus | "archived";
  productType?: string;
  updatedFrom?: string;
  updatedTo?: string;
  sortBy: ProductListSortField;
  sortOrder: ProductListSortOrder;
};

export type AdminProductListResponse = {
  data: AdminProductListItem[];
  meta: {
    pagination: {
      page: number;
      pageSize: number;
      totalItems: number;
      totalPages: number;
    };
  };
  links: {
    self: string;
    next: string | null;
    previous: string | null;
  };
};

export const categoryStatuses = ["draft", "active", "archived"] as const;
export const categoryLevels = ["A", "B", "C"] as const;

export type CategoryStatus = (typeof categoryStatuses)[number];
export type CategoryLevel = (typeof categoryLevels)[number];

export type CategoryTranslation = {
  name: string;
  slug: string;
  description: string;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type Category = {
  id: string;
  parentId: string | null;
  level: CategoryLevel;
  code: string;
  status: CategoryStatus;
  thai: CategoryTranslation | null;
  english: CategoryTranslation | null;
  createdAt: string;
  updatedAt: string;
};

export type CategoryTreeNode = Category & {
  children: CategoryTreeNode[];
};

export type CategoryTreeRow = CategoryTreeNode & {
  depth: number;
};

export type CategoryTreeDisplayRow = CategoryTreeRow & {
  treePrefix: string;
};
