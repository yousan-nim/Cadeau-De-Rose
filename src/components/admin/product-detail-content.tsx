"use client";

import { useCategoriesQuery, useProductQuery } from "@/modules/catalog/queries";
import { flattenCategoryTree } from "@/modules/catalog/categories";
import { ProductDetailView } from "./product-detail-view";
import { AdminDetailSkeleton } from "./admin-skeleton";

export function ProductDetailContent({ productId }: { productId: string }) {
  const result = useProductQuery(productId);
  const categories = useCategoriesQuery(
    Boolean(
      result.data?.categoryId || result.data?.additionalCategoryIds.length,
    ),
  );
  const names: Record<string, string> = {};
  for (const category of flattenCategoryTree(categories.data ?? [])) {
    const name = category.thai?.name || category.english?.name;
    if (name) names[category.id] = name;
  }
  if (!result.data && result.isPending) return <AdminDetailSkeleton />;
  if (!result.data)
    return (
      <section className="empty-state align-left">
        <h1>รายละเอียดสินค้า</h1>
        <>
          <p role="alert">{result.error?.message}</p>
          <button
            className="button button-secondary"
            onClick={() => {
              void result.refetch();
            }}
          >
            ลองใหม่
          </button>
        </>
      </section>
    );
  return (
    <>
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
      <ProductDetailView product={result.data} referenceNames={names} />
    </>
  );
}
