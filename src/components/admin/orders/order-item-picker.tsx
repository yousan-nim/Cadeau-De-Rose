"use client";
import { useState } from "react";
import { adminApiRoutes } from "@/lib/http/routes";
import { useAdminQuery } from "@/lib/admin-api/use-admin-query";
import {
  inventoryListSchema,
  type InventoryItem,
} from "@/modules/inventory/schemas";
import { AdminTableSkeleton } from "../admin-skeleton";

export type DraftOrderItem = {
  variantId: string;
  quantity: number;
  sku: string;
  warehouseId: string;
  warehouseName: string;
};
export function OrderItemPicker({
  items,
  onChange,
  disabled,
}: {
  items: DraftOrderItem[];
  onChange: (items: DraftOrderItem[]) => void;
  disabled: boolean;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const warehouse = items[0]?.warehouseId;
  const params = new URLSearchParams({
    page: String(page),
    pageSize: "20",
    ...(search ? { search } : {}),
    ...(warehouse ? { locationId: warehouse } : {}),
  });
  const url = `${adminApiRoutes.inventory}?${params}`;
  const result = useAdminQuery(
    "inventory",
    url,
    url,
    (v) => inventoryListSchema.parse(v),
    15_000,
  );
  function add(row: InventoryItem) {
    if (
      items.some((item) => item.variantId === row.variantId) ||
      (warehouse && warehouse !== row.locationId)
    )
      return;
    setPage(1);
    onChange([
      ...items,
      {
        variantId: row.variantId,
        quantity: 1,
        sku: row.sku,
        warehouseId: row.locationId,
        warehouseName: row.locationName,
      },
    ]);
  }
  return (
    <section className="product-detail-panel">
      <h2>สินค้าในคำสั่งซื้อ</h2>
      <p className="product-detail-note">
        เลือก SKU จากคลังเดียวกัน ระบบจะคำนวณราคาและ VAT จากข้อมูลจริงเมื่อสร้าง draft
        และยังไม่จองสินค้า
      </p>
      <p>
        คลังที่เลือก:{" "}
        <strong>{items[0]?.warehouseName ?? "เลือกจากสินค้าแถวแรก"}</strong>
      </p>
      {items.length ? (
        <div className="table-frame">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>จำนวน</th>
                <th>การทำงาน</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.variantId}>
                  <td>{item.sku}</td>
                  <td>
                    <input
                      aria-label={`จำนวน ${item.sku}`}
                      type="number"
                      min="1"
                      max="1000"
                      step="1"
                      value={item.quantity}
                      onChange={(e) =>
                        onChange(
                          items.map((row) =>
                            row.variantId === item.variantId
                              ? { ...row, quantity: Number(e.target.value) }
                              : row,
                          ),
                        )
                      }
                      disabled={disabled}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="text-button"
                      disabled={disabled}
                      onClick={() => {
                        onChange(
                          items.filter(
                            (row) => row.variantId !== item.variantId,
                          ),
                        );
                        setPage(1);
                      }}
                    >
                      ลบ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <form
        className="inventory-filters"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(
            String(
              new FormData(event.currentTarget).get("skuSearch") ?? "",
            ).trim(),
          );
          setPage(1);
        }}
      >
        <div className="form-field">
          <label htmlFor="skuSearch">ค้นหา SKU / ชื่อสินค้า</label>
          <input
            id="skuSearch"
            name="skuSearch"
            maxLength={200}
            disabled={disabled}
          />
        </div>
        <button className="button button-secondary" disabled={disabled}>
          ค้นหา
        </button>
      </form>
      {result.isPending ? (
        <AdminTableSkeleton rows={3} label="กำลังโหลด SKU" />
      ) : result.error ? (
        <p className="form-error" role="alert">
          {result.error.message}
        </p>
      ) : result.data ? (
        <>
          <div className="table-frame">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>คลัง</th>
                  <th>พร้อมขาย</th>
                  <th>เลือก</th>
                </tr>
              </thead>
              <tbody>
                {result.data.data.map((row) => (
                  <tr key={row.id}>
                    <td>{row.sku}</td>
                    <td>{row.locationName}</td>
                    <td>
                      {row.quantityAvailable === null
                        ? "ไม่ติดตาม"
                        : row.quantityAvailable}
                    </td>
                    <td>
                      <button
                        className="button button-secondary button-compact"
                        type="button"
                        disabled={
                          disabled ||
                          Boolean(warehouse && warehouse !== row.locationId) ||
                          items.length >= 100 ||
                          items.some((item) => item.variantId === row.variantId)
                        }
                        onClick={() => add(row)}
                      >
                        เพิ่ม
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!result.data.data.length ? <p>ไม่พบ SKU ในคลังที่เลือก</p> : null}
          <div className="product-pagination">
            <button
              className="button button-secondary"
              type="button"
              disabled={page <= 1 || disabled}
              onClick={() => setPage(page - 1)}
            >
              ก่อนหน้า
            </button>
            <span>
              หน้า {result.data.meta.pagination.totalPages ? page : 0} /{" "}
              {result.data.meta.pagination.totalPages}
            </span>
            <button
              className="button button-secondary"
              type="button"
              disabled={!result.data.links.next || disabled}
              onClick={() => setPage(page + 1)}
            >
              ถัดไป
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}
