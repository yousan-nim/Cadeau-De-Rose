export const productMediaBucket = "product-media";
export const productMediaMaximumFiles = 10;
export const productMediaMaximumBytes = 8 * 1024 * 1024;
export const productMediaMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type ProductMediaMimeType = (typeof productMediaMimeTypes)[number];

const extensionByMimeType: Record<ProductMediaMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function isProductMediaMimeType(
  value: string,
): value is ProductMediaMimeType {
  return productMediaMimeTypes.some((mimeType) => mimeType === value);
}

export function buildProductMediaPath(
  productId: string,
  mediaId: string,
  mimeType: ProductMediaMimeType,
) {
  return `products/${productId}/${mediaId}.${extensionByMimeType[mimeType]}`;
}
