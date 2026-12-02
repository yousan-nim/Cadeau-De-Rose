import { selectAdminProducts } from "./repository";

export async function listAdminProducts() {
  return selectAdminProducts();
}
