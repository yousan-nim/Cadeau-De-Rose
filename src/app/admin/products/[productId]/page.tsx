import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ProductDetailView } from "@/components/admin/product-detail-view";
import {
  getAdminProduct,
  listAdminCategories,
} from "@/modules/catalog/service";
import { flattenCategoryTree } from "@/modules/catalog/categories";
import { CatalogRepositoryError } from "@/modules/catalog/repository";

import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentStaff } from "@/lib/auth/staff-session";

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");

  const { productId } = await params;
  let product;
  let failure = "";
  try {
    if (!z.uuid().safeParse(productId).success) {
      failure = "ไม่พบสินค้า หรือสินค้านี้ถูกเก็บถาวรแล้ว";
    } else {
      product = await getAdminProduct(productId);
    }
  } catch (error) {
    if (error instanceof CatalogRepositoryError && error.databaseCode === "401")
      redirect("/admin/login");
    failure =
      error instanceof CatalogRepositoryError && error.databaseCode === "404"
        ? "ไม่พบสินค้า หรือสินค้านี้ถูกเก็บถาวรแล้ว"
        : "โหลดรายละเอียดสินค้าไม่สำเร็จ กรุณาลองอีกครั้ง";
  }

  const referenceNames: Record<string, string> = {};
  if (product && (product.categoryId || product.additionalCategoryIds.length)) {
    try {
      const categories = flattenCategoryTree(await listAdminCategories());
      for (const category of categories) {
        const name = category.thai?.name || category.english?.name;
        if (name) referenceNames[category.id] = name;
      }
    } catch {
      // Keep product details available if the category lookup is unavailable.
    }
  }

  return (
    <AdminShell staff={staff}>
      <main className="admin-page">
        <Link className="back-link" href="/admin/products">
          ← รายการสินค้า
        </Link>
        {product ? (
          <ProductDetailView
            product={product}
            referenceNames={referenceNames}
          />
        ) : (
          <section className="empty-state align-left" role="alert">
            <h1>รายละเอียดสินค้า</h1>
            <p>{failure}</p>
            <Link
              className="button button-secondary"
              href={`/admin/products/${encodeURIComponent(productId)}`}
            >
              ลองใหม่
            </Link>
          </section>
        )}
      </main>
    </AdminShell>
  );
}
