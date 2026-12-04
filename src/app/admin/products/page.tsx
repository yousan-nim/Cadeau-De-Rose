import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { ProductListFilters } from "@/components/admin/product-list-filters";
import { ProductListTable } from "@/components/admin/product-list-table";
import { canManageProducts } from "@/lib/auth/authorize";
import { getCurrentStaff } from "@/lib/auth/staff-session";
import {
  normalizeProductListQuery,
  productListPagePath,
  type ProductListSearchParams,
} from "@/modules/catalog/product-list";
import { listAdminProducts } from "@/modules/catalog/service";

export default async function AdminProductsPage({
  searchParams,
}: Readonly<{ searchParams: Promise<ProductListSearchParams> }>) {
  const [staff, rawSearchParams] = await Promise.all([
    getCurrentStaff(),
    searchParams,
  ]);
  if (!staff) redirect("/admin/login");

  const query = normalizeProductListQuery(rawSearchParams);
  const products = await listAdminProducts(query);
  const { pagination } = products.meta;
  const created =
    typeof rawSearchParams.created === "string"
      ? rawSearchParams.created
      : undefined;
  const hasFilters = Boolean(
    query.search ||
    query.status ||
    query.productType ||
    query.updatedFrom ||
    query.updatedTo,
  );
  const canCreate = canManageProducts(staff);

  return (
    <AdminShell staff={staff}>
      <main className="admin-page">
        <header className="admin-page-header">
          <div>
            <p className="eyebrow">Catalog</p>
            <h1>สินค้า</h1>
            <p>จัดการข้อมูลสินค้า คำแปล SKU และราคาขาย</p>
          </div>
          {canCreate ? (
            <Link className="button button-primary" href="/admin/products/new">
              เพิ่มสินค้า
            </Link>
          ) : null}
        </header>

        {created ? (
          <div className="alert alert-success" role="status">
            <strong>บันทึกสินค้าแล้ว</strong>
            <span>สินค้าใหม่ถูกเพิ่มเข้าสู่ catalog เรียบร้อย</span>
          </div>
        ) : null}

        <ProductListFilters query={query} />

        <section className="product-count-summary" aria-label="สรุปจำนวนสินค้า">
          <div>
            <span>สินค้าทั้งหมดที่ตรงกับการค้นหา</span>
            <strong>
              {pagination.totalItems.toLocaleString("th-TH")}{" "}
              <small>สินค้า</small>
            </strong>
          </div>
          <div>
            <span>Variants รวมเฉพาะหน้านี้</span>
            <strong>
              {products.data
                .reduce((total, product) => total + product.variantCount, 0)
                .toLocaleString("th-TH")}{" "}
              <small>SKU</small>
            </strong>
          </div>
        </section>

        {products.data.length ? (
          <>
            <div className="product-list-summary" role="status">
              <span>
                พบ {pagination.totalItems.toLocaleString("th-TH")} รายการ
              </span>
              <span>
                หน้า {pagination.page.toLocaleString("th-TH")} จาก{" "}
                {pagination.totalPages.toLocaleString("th-TH")}
              </span>
            </div>
            <ProductListTable products={products.data} />
            {pagination.totalPages > 1 ? (
              <nav className="product-pagination" aria-label="หน้ารายการสินค้า">
                {products.links.previous ? (
                  <Link
                    className="button button-secondary"
                    href={productListPagePath(query, pagination.page - 1)}
                  >
                    ก่อนหน้า
                  </Link>
                ) : (
                  <span className="button button-secondary is-disabled">
                    ก่อนหน้า
                  </span>
                )}
                <span>
                  {pagination.page.toLocaleString("th-TH")} /{" "}
                  {pagination.totalPages.toLocaleString("th-TH")}
                </span>
                {products.links.next ? (
                  <Link
                    className="button button-secondary"
                    href={productListPagePath(query, pagination.page + 1)}
                  >
                    ถัดไป
                  </Link>
                ) : (
                  <span className="button button-secondary is-disabled">
                    ถัดไป
                  </span>
                )}
              </nav>
            ) : null}
          </>
        ) : hasFilters ? (
          <section className="empty-state">
            <p className="eyebrow">No matching products</p>
            <h2>ไม่พบสินค้าที่ตรงกับตัวกรอง</h2>
            <p>ลองเปลี่ยนคำค้นหา สถานะ หรือล้างตัวกรองทั้งหมด</p>
            <Link className="button button-secondary" href="/admin/products">
              ล้างตัวกรอง
            </Link>
          </section>
        ) : (
          <section className="empty-state">
            <p className="eyebrow">No products yet</p>
            <h2>ยังไม่มีสินค้าใน catalog</h2>
            <p>เพิ่มสินค้าชิ้นแรกพร้อมข้อมูลภาษาไทยและอังกฤษ</p>
            {canCreate ? (
              <Link
                className="button button-primary"
                href="/admin/products/new"
              >
                เพิ่มสินค้าชิ้นแรก
              </Link>
            ) : null}
          </section>
        )}
      </main>
    </AdminShell>
  );
}
