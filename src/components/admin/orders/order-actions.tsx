"use client";
import { useState } from "react";
import { z } from "zod";
import { adminApiRoutes } from "@/lib/http/routes";
import {
  addOrderNoteSchema,
  cancelOrderSchema,
  cancellationResponseSchema,
  orderDetailResponseSchema,
  orderNoteSchema,
  patchOrderSchema,
  transitionOrderSchema,
  type OrderDetail,
} from "@/modules/orders/schemas";
import {
  canCancelOrder,
  nextOrderTransition,
  orderLabel,
} from "@/modules/orders/presentation";
import { InventoryModal } from "../inventory-modal";
import { OrderAddressFields, addressFromForm } from "./order-shared";
import { useOrderCommand, OrderCommandFeedback } from "./use-order-command";

type Action = "patch" | "transitions" | "cancellations" | "notes";
const actionTitles = {
  patch: "แก้ข้อมูลติดต่อ / ที่อยู่",
  transitions: "เปลี่ยนสถานะคำสั่งซื้อ",
  cancellations: "ยกเลิกคำสั่งซื้อ",
  notes: "เพิ่มหมายเหตุ",
};

function OrderActionForm({
  order,
  action,
  onLock,
  onComplete,
}: {
  order: OrderDetail;
  action: Action;
  onLock: (locked: boolean) => void;
  onComplete: (message: string) => void;
}) {
  const [snapshot] = useState(order);
  const [shipping, setShipping] = useState(false);
  const [billing, setBilling] = useState(false);
  const schema: z.ZodType<{ data: unknown }> =
    action === "cancellations"
      ? cancellationResponseSchema
      : action === "notes"
        ? z.object({ data: orderNoteSchema })
        : orderDetailResponseSchema;
  const command = useOrderCommand({
    url: `${adminApiRoutes.orders}/${snapshot.id}${action === "patch" ? "" : `/${action}`}`,
    method: action === "patch" ? "PATCH" : "POST",
    schema,
    onLock,
    stock: action === "transitions" || action === "cancellations",
    onReview: onComplete,
    onSaved: (result) => {
      const cancellation = cancellationResponseSchema.safeParse(result);
      onComplete(
        action === "cancellations" &&
          cancellation.success &&
          cancellation.data.data.refundRequired
          ? "ยกเลิกคำสั่งซื้อแล้ว · ต้องดำเนินการคืนเงินต่อ การยกเลิกนี้ยังไม่ได้คืนเงิน"
          : "บันทึกสำเร็จ โหลดข้อมูลล่าสุดแล้ว",
      );
    },
  });
  const locked = command.busy || command.uncertain;
  const next = nextOrderTransition(snapshot);
  return (
    <form
      className="order-action-form"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        let parsed;
        if (action === "notes")
          parsed = addOrderNoteSchema.safeParse({
            body: form.get("body"),
            isCustomerVisible: form.get("isCustomerVisible") === "on",
          });
        else if (action === "cancellations")
          parsed = cancelOrderSchema.safeParse({
            expectedVersion: snapshot.version,
            reason: form.get("reason"),
            ...(form.get("reasonCode")
              ? { reasonCode: form.get("reasonCode") }
              : {}),
            releaseInventory: true,
          });
        else if (action === "transitions")
          parsed = transitionOrderSchema.safeParse({
            expectedVersion: snapshot.version,
            toStatus: next,
            note: String(form.get("note") ?? ""),
            ...(form.get("reasonCode")
              ? { reasonCode: form.get("reasonCode") }
              : {}),
          });
        else
          parsed = patchOrderSchema.safeParse({
            expectedVersion: snapshot.version,
            contactPhone: form.get("contactPhone"),
            contactEmail: String(form.get("contactEmail") || "").trim() || null,
            ...(snapshot.orderStatus === "draft"
              ? {
                  customerNote:
                    String(form.get("customerNote") || "").trim() || null,
                  ...(shipping
                    ? { shippingAddress: addressFromForm(form, "shipping") }
                    : {}),
                  ...(billing
                    ? { billingAddress: addressFromForm(form, "billing") }
                    : {}),
                }
              : {}),
          });
        if (!parsed.success) {
          command.setError(
            parsed.error.issues
              .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
              .join(" • "),
          );
          return;
        }
        void command.run(parsed.data);
      }}
    >
      <fieldset
        className="product-form-fieldset order-form-fields"
        disabled={locked}
      >
        {action === "patch" ? (
          <>
            <div className="form-grid form-grid-two">
              <div className="form-field">
                <label htmlFor="edit-order-phone">เบอร์โทร *</label>
                <input
                  id="edit-order-phone"
                  name="contactPhone"
                  defaultValue={snapshot.contactPhone}
                  minLength={6}
                  maxLength={40}
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="edit-order-email">อีเมล (เว้นว่างเพื่อล้างค่า)</label>
                <input
                  id="edit-order-email"
                  name="contactEmail"
                  defaultValue={snapshot.contactEmail ?? ""}
                  type="email"
                  maxLength={320}
                />
              </div>
            </div>
            {snapshot.orderStatus === "draft" ? (
              <>
                <div className="form-field">
                  <label htmlFor="edit-customer-note">หมายเหตุลูกค้า</label>
                  <textarea
                    id="edit-customer-note"
                    name="customerNote"
                    defaultValue={snapshot.customerNote ?? ""}
                    maxLength={5000}
                    rows={3}
                  />
                </div>
                <label className="order-checkbox">
                  <input
                    type="checkbox"
                    checked={shipping}
                    onChange={(e) => setShipping(e.target.checked)}
                  />
                  แก้ที่อยู่จัดส่ง
                </label>
                {shipping ? (
                  <OrderAddressFields
                    prefix="shipping"
                    value={snapshot.addresses.find(
                      (a) => a.addressType === "shipping",
                    )}
                  />
                ) : null}
                <label className="order-checkbox">
                  <input
                    type="checkbox"
                    checked={billing}
                    onChange={(e) => setBilling(e.target.checked)}
                  />
                  แก้ที่อยู่ใบกำกับภาษี
                </label>
                {billing ? (
                  <OrderAddressFields
                    prefix="billing"
                    value={snapshot.addresses.find(
                      (a) => a.addressType === "billing",
                    )}
                  />
                ) : null}
              </>
            ) : null}
          </>
        ) : null}
        {action === "transitions" ? (
          <>
            <p>
              เปลี่ยนจาก <strong>{orderLabel(snapshot.orderStatus)}</strong> เป็น{" "}
              <strong>{next ? orderLabel(next) : "—"}</strong>
            </p>
            <p className="product-detail-note">
              ระบบจะตรวจการชำระเงิน ที่อยู่ และสต็อกอีกครั้ง การรอชำระเงินจะจองสินค้า 30 นาที
            </p>
            <div className="form-field">
              <label htmlFor="transition-note">หมายเหตุ</label>
              <textarea
                id="transition-note"
                name="note"
                maxLength={2000}
                rows={3}
              />
            </div>
          </>
        ) : null}
        {action === "cancellations" ? (
          <>
            <p>ยกเลิกทั้งคำสั่งซื้อและปล่อยยอดจอง โดยไม่เพิ่มจำนวนในคลัง</p>
            {snapshot.paidAmount > snapshot.refundedAmount ? (
              <div className="alert alert-error">
                มีเงินรับแล้ว ต้องดำเนินการคืนเงินแยกหลังยกเลิก
              </div>
            ) : null}
            <div className="form-field">
              <label htmlFor="cancel-reason">เหตุผลยกเลิก *</label>
              <textarea
                id="cancel-reason"
                name="reason"
                required
                maxLength={1000}
                rows={3}
              />
            </div>
          </>
        ) : null}
        {action === "transitions" || action === "cancellations" ? (
          <div className="form-field">
            <label htmlFor="order-reason-code">รหัสเหตุผล (ถ้ามี)</label>
            <input id="order-reason-code" name="reasonCode" maxLength={100} />
          </div>
        ) : null}
        {action === "notes" ? (
          <>
            <div className="form-field">
              <label htmlFor="order-note-body">หมายเหตุ *</label>
              <textarea
                id="order-note-body"
                name="body"
                required
                maxLength={5000}
                rows={5}
              />
            </div>
            <label className="order-checkbox">
              <input name="isCustomerVisible" type="checkbox" />
              ให้ลูกค้าเห็นหมายเหตุนี้
            </label>
          </>
        ) : null}
      </fieldset>
      <OrderCommandFeedback {...command} />
      <button
        type="submit"
        className="button button-primary"
        disabled={locked || (action === "transitions" && !next)}
      >
        {command.busy
          ? "กำลังบันทึก…"
          : action === "cancellations"
            ? "ยืนยันยกเลิกคำสั่งซื้อ"
            : "บันทึก"}
      </button>
    </form>
  );
}

export function OrderActions({
  order,
  canOperate,
  canEdit,
  onNotice,
}: {
  order: OrderDetail;
  canOperate: boolean;
  canEdit: boolean;
  onNotice: (message: string) => void;
}) {
  const [action, setAction] = useState<Action | null>(null);
  const [locked, setLocked] = useState(false);
  const next = nextOrderTransition(order);
  return (
    <>
      <div className="order-action-buttons">
        {canEdit && ["draft", "pending_payment"].includes(order.orderStatus) ? (
          <button
            className="button button-secondary"
            onClick={() => setAction("patch")}
          >
            แก้ข้อมูลติดต่อ{order.orderStatus === "draft" ? " / ที่อยู่" : ""}
          </button>
        ) : null}
        {canOperate && next ? (
          <button
            className="button button-primary"
            onClick={() => setAction("transitions")}
          >
            เปลี่ยนเป็น {orderLabel(next)}
          </button>
        ) : null}
        {canEdit ? (
          <button
            className="button button-secondary"
            onClick={() => setAction("notes")}
          >
            เพิ่มหมายเหตุ
          </button>
        ) : null}
        {canOperate ? (
          <button
            className="button button-secondary"
            disabled={!canCancelOrder(order)}
            onClick={() => setAction("cancellations")}
          >
            ยกเลิกคำสั่งซื้อ
          </button>
        ) : null}
      </div>
      {order.orderStatus === "pending_payment" && !next ? (
        <p className="product-detail-note">
          ยืนยันคำสั่งซื้อได้เมื่อชำระเงิน/อนุมัติวงเงิน หรือมีรายการเก็บเงินปลายทางที่ใช้ได้
        </p>
      ) : null}
      {action ? (
        <InventoryModal
          busy={locked}
          labelledBy="order-action-title"
          onClose={() => setAction(null)}
        >
          <header className="inventory-selection-heading">
            <div>
              <h2 id="order-action-title">{actionTitles[action]}</h2>
              <p>{order.orderNumber}</p>
            </div>
            <button
              className="text-button"
              disabled={locked}
              onClick={() => setAction(null)}
            >
              ปิด
            </button>
          </header>
          <OrderActionForm
            key={action}
            order={order}
            action={action}
            onLock={setLocked}
            onComplete={(message) => {
              setAction(null);
              onNotice(message);
            }}
          />
        </InventoryModal>
      ) : null}
    </>
  );
}
