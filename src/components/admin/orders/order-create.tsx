"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminApiRoutes } from "@/lib/http/routes";
import {
  createOrderSchema,
  orderDetailResponseSchema,
} from "@/modules/orders/schemas";
import { OrderAddressFields, addressFromForm } from "./order-shared";
import { OrderItemPicker, type DraftOrderItem } from "./order-item-picker";
import { useOrderCommand, OrderCommandFeedback } from "./use-order-command";

export function OrderCreate() {
  const router = useRouter();
  const [items, setItems] = useState<DraftOrderItem[]>([]);
  const [shipping, setShipping] = useState(true);
  const [billing, setBilling] = useState(false);
  const command = useOrderCommand({
    url: adminApiRoutes.orders,
    schema: orderDetailResponseSchema,
    onSaved: (result) => router.replace(`/admin/orders/${result.data.id}`),
  });
  const locked = command.busy || command.uncertain;
  return (
    <main className="admin-page">
      <Link className="back-link" href="/admin/orders">
        ← คำสั่งซื้อ
      </Link>
      <header className="admin-page-header">
        <div>
          <p className="eyebrow">Manual order</p>
          <h1>สร้างคำสั่งซื้อ</h1>
          <p>เริ่มจากฉบับร่าง ตรวจยอดรวมจริงก่อนยืนยันรอชำระเงิน</p>
        </div>
      </header>
      <OrderItemPicker items={items} onChange={setItems} disabled={locked} />
      <form
        className="order-create-form"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const payload = createOrderSchema.safeParse({
            contactPhone: form.get("contactPhone"),
            contactEmail: String(form.get("contactEmail") || "").trim() || null,
            warehouseId: items[0]?.warehouseId,
            locale: form.get("locale"),
            items: items.map(({ variantId, quantity }) => ({
              variantId,
              quantity,
            })),
            customerNote: String(form.get("customerNote") || "").trim() || null,
            ...(form.get("shippingMethodId")
              ? { shippingMethodId: form.get("shippingMethodId") }
              : {}),
            ...(shipping
              ? { shippingAddress: addressFromForm(form, "shipping") }
              : {}),
            ...(billing
              ? { billingAddress: addressFromForm(form, "billing") }
              : {}),
          });
          if (!payload.success) {
            command.setError(
              payload.error.issues
                .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
                .join(" • "),
            );
            return;
          }
          void command.run(payload.data);
        }}
      >
        <fieldset
          disabled={locked}
          className="product-form-fieldset product-detail-section"
        >
          <section className="product-detail-panel">
            <h2>ข้อมูลลูกค้า</h2>
            <div className="form-grid form-grid-two">
              <div className="form-field">
                <label htmlFor="contactPhone">โทรศัพท์ *</label>
                <input
                  id="contactPhone"
                  name="contactPhone"
                  minLength={6}
                  maxLength={40}
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="contactEmail">อีเมล</label>
                <input
                  id="contactEmail"
                  name="contactEmail"
                  type="email"
                  maxLength={320}
                />
              </div>
              <div className="form-field">
                <label htmlFor="locale">ภาษา</label>
                <select id="locale" name="locale" defaultValue="th-TH">
                  <option value="th-TH">ไทย</option>
                  <option value="en-US">English</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="shippingMethodId">วิธีจัดส่ง (UUID ถ้ามี)</label>
                <input id="shippingMethodId" name="shippingMethodId" />
                <small>หากไม่ระบุ ค่าจัดส่ง draft เป็น 0</small>
              </div>
              <div className="form-field form-field-wide">
                <label htmlFor="customerNote">หมายเหตุลูกค้า</label>
                <textarea
                  id="customerNote"
                  name="customerNote"
                  maxLength={5000}
                  rows={3}
                />
              </div>
            </div>
          </section>
          <section className="product-detail-panel product-detail-section">
            <label className="order-checkbox">
              <input
                type="checkbox"
                checked={shipping}
                onChange={(e) => setShipping(e.target.checked)}
              />
              ระบุที่อยู่จัดส่ง
            </label>
            {shipping ? <OrderAddressFields prefix="shipping" /> : null}
          </section>
          <section className="product-detail-panel product-detail-section">
            <label className="order-checkbox">
              <input
                type="checkbox"
                checked={billing}
                onChange={(e) => setBilling(e.target.checked)}
              />
              ระบุที่อยู่ใบกำกับภาษี
            </label>
            {billing ? <OrderAddressFields prefix="billing" /> : null}
          </section>
        </fieldset>
        <OrderCommandFeedback {...command} />
        <div className="form-actions">
          {!locked ? (
            <Link className="button button-secondary" href="/admin/orders">
              ยกเลิก
            </Link>
          ) : null}
          <button
            className="button button-primary"
            disabled={locked || !items.length}
          >
            {command.busy ? "กำลังสร้าง…" : "สร้างคำสั่งซื้อฉบับร่าง"}
          </button>
        </div>
      </form>
    </main>
  );
}
