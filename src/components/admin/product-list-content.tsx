"use client";
import Link from "next/link";

import { ProductListFilters } from "@/components/admin/product-list-filters";
import { ProductListTable } from "@/components/admin/product-list-table";
import { productListPagePath } from "@/modules/catalog/product-list";
import type { AdminProductListQuery } from "@/modules/catalog/types";
import { useProductsQuery } from "@/modules/catalog/queries";
import { AdminTableSkeleton } from "./admin-skeleton";

function ProductListHeader({ canCreate }: { canCreate: boolean }) {
  return (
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
  );
}

export function ProductListContent({
  query,
  canCreate,
  created,
  storageBaseUrl,
}: {
  query: AdminProductListQuery;
  canCreate: boolean;
  created?: string;
  storageBaseUrl?: string;
}) {
  const result = useProductsQuery(query);
  const products = result.data;
  if (!products)
    return (
      <main className="admin-page">
        <ProductListHeader canCreate={canCreate} />
        <ProductListFilters key={JSON.stringify(query)} query={query} />
        {result.isPending ? (
          <AdminTableSkeleton label="กำลังโหลดรายการสินค้า" />
        ) : (
          <div className="alert alert-error" role="alert">
            {result.error?.message}
            <button
              className="text-button"
              onClick={() => {
                void result.refetch();
              }}
            >
              ลองใหม่
            </button>
          </div>
        )}
      </main>
    );
  const { pagination } = products.meta;
  const hasFilters = Boolean(
    query.search ||
    query.status ||
    query.productType ||
    query.updatedFrom ||
    query.updatedTo,
  );

  return (
    <main className="admin-page">
      {result.isFetching ? (
        <p role="status" className="product-detail-note">
          กำลังอัปเดตข้อมูล…
        </p>
      ) : null}
      {result.isError ? (
        <p role="alert" className="form-error">
          อัปเดตข้อมูลไม่สำเร็จ กำลังแสดงข้อมูลก่อนหน้า · {result.error.message}
        </p>
      ) : null}
      <ProductListHeader canCreate={canCreate} />

      {created ? (
        <div className="alert alert-success" role="status">
          <strong>บันทึกสินค้าแล้ว</strong>
          <span>สินค้าใหม่ถูกเพิ่มเข้าสู่ catalog เรียบร้อย</span>
        </div>
      ) : null}

      <ProductListFilters key={JSON.stringify(query)} query={query} />

      <section className="product-count-summary" aria-label="สรุปจำนวนสินค้า">
        <div>
          <span>สินค้าทั้งหมดที่ตรงกับการค้นหา</span>
          <strong>
            {pagination.totalItems.toLocaleString("th-TH")} <small>สินค้า</small>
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
          <ProductListTable
            products={products.data}
            storageBaseUrl={storageBaseUrl}
          />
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
            <Link className="button button-primary" href="/admin/products/new">
              เพิ่มสินค้าชิ้นแรก
            </Link>
          ) : null}
        </section>
      )}
    </main>
  );
}
