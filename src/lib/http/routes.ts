const adminApiBaseUrl = (
  process.env.NEXT_PUBLIC_ADMIN_API_URL?.trim() || "http://localhost:4001"
).replace(/\/$/, "");

export const adminApiRoutes = {
  health: `${adminApiBaseUrl}/api/v1/health`,
  session: `${adminApiBaseUrl}/api/v1/auth/staff/session`,
  staffLogin: `${adminApiBaseUrl}/api/v1/auth/staff/login`,
  staffSignout: `${adminApiBaseUrl}/api/v1/auth/staff/signout`,
  products: `${adminApiBaseUrl}/api/v1/admin/products`,
  categories: `${adminApiBaseUrl}/api/v1/admin/categories`,
  productMedia: `${adminApiBaseUrl}/api/v1/admin/product-media`,
  inventory: `${adminApiBaseUrl}/api/v1/admin/inventory`,
  orders: `${adminApiBaseUrl}/api/v1/admin/orders`,
  dashboard: `${adminApiBaseUrl}/api/v1/admin/dashboard/summary`,
} as const;

export function adminCategoryRoute(categoryId: string) {
  return `${adminApiRoutes.categories}/${encodeURIComponent(categoryId)}`;
}

export function productMediaUploadRoute(productId: string, mediaId: string) {
  return `${adminApiRoutes.productMedia}/${encodeURIComponent(productId)}/${encodeURIComponent(mediaId)}`;
}
