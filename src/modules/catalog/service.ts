import { insertProduct, selectAdminProducts } from "./repository";
import type { CreateProductInput } from "./schemas";

import { bahtToSatang } from "@/lib/money/calculate";

export async function createProduct(input: CreateProductInput) {
  return insertProduct({
    ...input,
    priceAmount: bahtToSatang(input.priceBaht),
  });
}

export async function listAdminProducts() {
  return selectAdminProducts();
}
