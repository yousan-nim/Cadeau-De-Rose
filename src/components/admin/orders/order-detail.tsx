"use client";
import Link from "next/link";
import { useState } from "react";
import { useOrder } from "@/modules/orders/queries";
import { AdminDetailSkeleton } from "../admin-skeleton";
import { OrderActions } from "./order-actions";
import { OrderDetailView } from "./order-detail-view";
import { OrderStatus } from "./order-shared";

export function OrderDetailContent({
  orderId,
  canOperate,
  canEdit,
  storageBaseUrl,
}: {
  orderId: string;
  canOperate: boolean;
  canEdit: boolean;
  storageBaseUrl?: string;
}) {
  const result = useOrder(orderId);
  const [notice, setNotice] = useState("");
  const order = result.data;
  return (
    <main className="admin-page">
      <Link className="back-link" href="/admin/orders">
        ← รายการคำสั่งซื้อ
      </Link>
      {!order && result.isPending ? (
        <AdminDetailSkeleton />
      ) : !order ? (
        <div className="alert alert-error" role="alert">
          <h1>รายละเอียดคำสั่งซื้อ</h1>
          <p>{result.error?.message}</p>
          <button
            className="button button-secondary"
            onClick={() => {
              void result.refetch();
            }}
          >
            ลองใหม่
          </button>
        </div>
      ) : (
        <>
          <header className="admin-page-header">
            <div>
              <p className="eyebrow">Order details</p>
              <h1>{order.orderNumber}</h1>
              <div className="order-statuses">
                <OrderStatus value={order.orderStatus} />
                <OrderStatus value={order.paymentStatus} />
                <OrderStatus value={order.fulfillmentStatus} />
              </div>
            </div>
            <button
              className="button button-secondary"
              onClick={() => {
                void result.refetch();
              }}
            >
              โหลดข้อมูลล่าสุด
            </button>
          </header>
          {notice ? (
            <div className="alert" role="status">
              {notice}
            </div>
          ) : null}
          {result.isFetching ? (
            <p className="product-detail-note" role="status">
              กำลังอัปเดตข้อมูล…
            </p>
          ) : null}
          {result.error ? (
            <p role="alert" className="form-error">
              โหลดข้อมูลล่าสุดไม่สำเร็จ · {result.error.message}
            </p>
          ) : null}
          <OrderActions
            order={order}
            canOperate={canOperate}
            canEdit={canEdit}
            onNotice={setNotice}
          />
          <OrderDetailView order={order} storageBaseUrl={storageBaseUrl} />
        </>
      )}
    </main>
  );
}
