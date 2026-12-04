import {
  selectAdminProduct,
  selectAdminCategory,
  selectAdminCategoryTree,
  selectAdminProducts,
} from "./repository";
import type { AdminProductListQuery } from "./types";

export async function getAdminProduct(productId: string) {
  return selectAdminProduct(productId);
}

export async function listAdminProducts(query: AdminProductListQuery) {
  return selectAdminProducts(query);
}

export async function listAdminCategories() {
  return selectAdminCategoryTree();
}

export async function getAdminCategory(categoryId: string) {
  return selectAdminCategory(categoryId);
}
