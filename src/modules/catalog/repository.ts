import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";

import type { AdminProductListItem, CreateProductRecord } from "./types";

export class CatalogRepositoryError extends Error {
  constructor(
    public readonly databaseCode: string | undefined,
    message: string,
  ) {
    super(message);
    this.name = "CatalogRepositoryError";
  }
}

export async function insertProduct(record: CreateProductRecord) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc("admin_create_product", {
    p_product_id: record.productId,
    p_product_code: record.productCode,
    p_internal_name: record.internalName,
    p_product_type: record.productType,
    p_status: record.status,
    p_sku: record.sku,
    p_price_amount: record.priceAmount,
    p_thai_name: record.thai.name,
    p_thai_slug: record.thai.slug,
    p_thai_short_description: record.thai.shortDescription,
    p_thai_description: record.thai.description,
    p_english_name: record.english.name,
    p_english_slug: record.english.slug,
    p_english_short_description: record.english.shortDescription,
    p_english_description: record.english.description,
    p_media: record.media as unknown as Json,
  });

  if (error) {
    throw new CatalogRepositoryError(error.code, error.message);
  }

  return data;
}

export async function selectAdminProducts(): Promise<AdminProductListItem[]> {
  const supabase = await createServerSupabaseClient();
  const { data: products, error: productError } = await supabase
    .from("products")
    .select("id, product_code, internal_name, status, updated_at")
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  if (productError) {
    throw new CatalogRepositoryError(productError.code, productError.message);
  }

  if (!products.length) return [];

  const { data: variants, error: variantError } = await supabase
    .from("product_variants")
    .select("product_id, sku, price_amount, currency")
    .in(
      "product_id",
      products.map((product) => product.id),
    )
    .order("created_at", { ascending: true });

  if (variantError) {
    throw new CatalogRepositoryError(variantError.code, variantError.message);
  }

  const firstVariantByProduct = new Map(
    variants.map((variant) => [variant.product_id, variant]),
  );

  return products.flatMap((product) => {
    const variant = firstVariantByProduct.get(product.id);
    if (!variant) return [];

    return [
      {
        id: product.id,
        productCode: product.product_code,
        internalName: product.internal_name,
        status: product.status,
        sku: variant.sku,
        priceAmount: variant.price_amount,
        currency: variant.currency,
        updatedAt: product.updated_at,
      },
    ];
  });
}
