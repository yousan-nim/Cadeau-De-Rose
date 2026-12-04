"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type { AdminProductListQuery } from "@/modules/catalog/types";

export function ProductListFilters({
  query,
}: Readonly<{ query: AdminProductListQuery }>) {
  const router = useRouter();
  return (
    <form
      className="product-list-filters"
      action="/admin/products"
      method="get"
      onSubmit={(event) => {
        event.preventDefault();
        const params = new URLSearchParams();
        for (const [key, value] of new FormData(event.currentTarget)) {
          if (typeof value === "string" && value.trim())
            params.set(key, value.trim());
        }
        router.push(`/admin/products?${params}`);
      }}
    >
      <input type="hidden" name="page" value="1" />
      <div className="form-field product-search-field">
        <label htmlFor="product-search">ค้นหาสินค้า</label>
        <input
          id="product-search"
          name="search"
          type="search"
          maxLength={200}
          defaultValue={query.search ?? ""}
          placeholder="รหัสสินค้า ชื่อภายใน หรือชื่อสินค้า"
        />
      </div>
      <div className="form-field">
        <label htmlFor="product-status">สถานะ</label>
        <select
          id="product-status"
          name="status"
          defaultValue={query.status ?? ""}
        >
          <option value="">ทุกสถานะ</option>
          <option value="draft">ฉบับร่าง</option>
          <option value="active">เผยแพร่</option>
          <option value="archived">เก็บถาวร</option>
        </select>
      </div>
      <div className="form-field">
        <label htmlFor="product-sort-by">เรียงตาม</label>
        <select id="product-sort-by" name="sortBy" defaultValue={query.sortBy}>
          <option value="createdAt">วันที่สร้าง</option>
          <option value="updatedAt">วันที่แก้ไข</option>
          <option value="productCode">รหัสสินค้า</option>
          <option value="internalName">ชื่อภายใน</option>
          <option value="status">สถานะ</option>
        </select>
      </div>
      <div className="form-field">
        <label htmlFor="product-sort-order">ลำดับ</label>
        <select
          id="product-sort-order"
          name="sortOrder"
          defaultValue={query.sortOrder}
        >
          <option value="desc">มากไปน้อย</option>
          <option value="asc">น้อยไปมาก</option>
        </select>
      </div>
      <input type="hidden" name="pageSize" value={query.pageSize} />
      <div className="product-filter-actions">
        <button className="button button-primary" type="submit">
          ค้นหา
        </button>
        <Link className="button button-secondary" href="/admin/products">
          ล้างตัวกรอง
        </Link>
      </div>
    </form>
  );
}
