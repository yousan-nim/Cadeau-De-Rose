"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOrders } from "@/modules/orders/queries";
import {
  orderStatuses,
  paymentStatuses,
  fulfillmentStatuses,
  sourceChannels,
} from "@/modules/orders/schemas";
import { orderLabel, orderMoney } from "@/modules/orders/presentation";
import { orderListQuery } from "@/modules/orders/query";
import { formatInventoryTimestamp } from "@/modules/inventory/format";
import { AdminTableSkeleton } from "../admin-skeleton";
import { OrderPagination, OrderStatus } from "./order-shared";

export function OrdersList({
  query,
  canCreate,
}: {
  query: string;
  canCreate: boolean;
}) {
  const result = useOrders(query);
  const router = useRouter();
  const params = new URLSearchParams(query);
  const filters = [
    ["orderStatus", "สถานะคำสั่งซื้อ", orderStatuses],
    ["paymentStatus", "การชำระเงิน", paymentStatuses],
    ["fulfillmentStatus", "การจัดส่ง", fulfillmentStatuses],
    ["sourceChannel", "ช่องทาง", sourceChannels],
  ] as const;
  return (
    <main className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="eyebrow">Orders</p>
          <h1>คำสั่งซื้อ</h1>
          <p>ติดตามคำสั่งซื้อ การชำระเงิน และสถานะจัดส่ง</p>
        </div>
        {canCreate ? (
          <Link className="button button-primary" href="/admin/orders/new">
            สร้างคำสั่งซื้อ
          </Link>
        ) : null}
      </header>
      <form
        key={query}
        className="inventory-filters"
        onSubmit={(event) => {
          event.preventDefault();
          const values = Object.fromEntries(
            new FormData(event.currentTarget),
          ) as Record<string, string>;
          router.push(
            `/admin/orders?${orderListQuery({ ...values, page: "1" })}`,
          );
        }}
      >
        <div className="form-field">
          <label htmlFor="order-search">ค้นหาคำสั่งซื้อ / ลูกค้า</label>
          <input
            id="order-search"
            name="search"
            type="search"
            maxLength={200}
            defaultValue={params.get("search") ?? ""}
            placeholder="เลข Order, email, โทรศัพท์, ชื่อผู้รับ"
          />
        </div>
        {filters.map(([key, label, options]) => (
          <div className="form-field" key={key}>
            <label htmlFor={`orders-${key}`}>{label}</label>
            <select
              id={`orders-${key}`}
              name={key}
              defaultValue={params.get(key) ?? ""}
            >
              <option value="">ทั้งหมด</option>
              {options.map((value) => (
                <option key={value} value={value}>
                  {orderLabel(value)}
                </option>
              ))}
            </select>
          </div>
        ))}
        {[
          ["placedFrom", "สั่งตั้งแต่"],
          ["placedTo", "สั่งถึง"],
        ].map(([key, label]) => (
          <div className="form-field" key={key}>
            <label htmlFor={key}>{label} (RFC3339)</label>
            <input
              id={key}
              name={key}
              defaultValue={params.get(key) ?? ""}
              placeholder="2026-12-04T00:00:00+07:00"
            />
          </div>
        ))}
        <div className="form-field">
          <label htmlFor="orders-sort">เรียงตาม</label>
          <select
            id="orders-sort"
            name="sortBy"
            defaultValue={params.get("sortBy") ?? "createdAt"}
          >
            {[
              ["createdAt", "วันที่สร้าง"],
              ["updatedAt", "วันที่แก้ไข"],
              ["placedAt", "วันที่สั่ง"],
              ["orderNumber", "เลขคำสั่งซื้อ"],
              ["totalAmount", "ยอดรวม"],
            ].map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="orders-direction">ลำดับ</label>
          <select
            id="orders-direction"
            name="sortOrder"
            defaultValue={params.get("sortOrder") ?? "desc"}
          >
            <option value="desc">มากไปน้อย</option>
            <option value="asc">น้อยไปมาก</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="orders-size">ต่อหน้า</label>
          <select
            id="orders-size"
            name="pageSize"
            defaultValue={params.get("pageSize") ?? "20"}
          >
            {[20, 50, 100].map((size) => (
              <option key={size}>{size}</option>
            ))}
          </select>
        </div>
        <div className="product-filter-actions">
          <button className="button button-primary">ค้นหา</button>
          <Link className="button button-secondary" href="/admin/orders">
            ล้างตัวกรอง
          </Link>
        </div>
      </form>
      {result.isFetching && result.data ? (
        <p className="product-detail-note" role="status">
          กำลังอัปเดตข้อมูล…
        </p>
      ) : null}
      {result.error ? (
        <div className="alert alert-error" role="alert">
          {result.error.message}
          <button
            className="text-button"
            onClick={() => {
              void result.refetch();
            }}
          >
            ลองใหม่
          </button>
        </div>
      ) : null}
      {result.isPending ? (
        <AdminTableSkeleton label="กำลังโหลดคำสั่งซื้อ" />
      ) : result.data ? (
        <>
          {result.data.data.length ? (
            <div className="table-frame">
              <table>
                <caption className="sr-only">รายการคำสั่งซื้อ</caption>
                <thead>
                  <tr>
                    <th>คำสั่งซื้อ / วันที่</th>
                    <th>ลูกค้า</th>
                    <th>สถานะ</th>
                    <th>ยอดรวม</th>
                    <th>ชำระแล้ว / ค้างชำระ</th>
                    <th>จำนวนชิ้น</th>
                    <th>ช่องทาง</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.data.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <Link
                          className="text-link"
                          href={`/admin/orders/${order.id}`}
                        >
                          {order.orderNumber}
                        </Link>
                        <small>
                          {formatInventoryTimestamp(
                            order.placedAt || order.createdAt,
                          )}
                        </small>
                      </td>
                      <td>
                        {order.customerName || "ไม่ระบุชื่อ"}
                        <small>{order.contactPhone}</small>
                        <small>{order.contactEmail}</small>
                      </td>
                      <td>
                        <OrderStatus value={order.orderStatus} />
                        <small>
                          <OrderStatus value={order.paymentStatus} />
                        </small>
                        <small>
                          <OrderStatus value={order.fulfillmentStatus} />
                        </small>
                      </td>
                      <td>{orderMoney(order.totalAmount, order.currency)}</td>
                      <td>
                        {orderMoney(order.paidAmount, order.currency)}
                        <small>
                          ค้าง{" "}
                          {orderMoney(order.outstandingAmount, order.currency)}
                        </small>
                      </td>
                      <td>{order.itemCount.toLocaleString("th-TH")}</td>
                      <td>{order.sourceChannel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <section className="empty-state">
              <h2>ไม่พบคำสั่งซื้อ</h2>
              <p>ลองเปลี่ยนคำค้นหาหรือตัวกรอง</p>
            </section>
          )}
          <OrderPagination data={result.data} query={query} />
        </>
      ) : null}
    </main>
  );
}
