import type { OrderDetail } from "./schemas";

export const orderLabels: Record<string, string> = {
  draft: "ฉบับร่าง",
  pending_payment: "รอชำระเงิน",
  confirmed: "ยืนยันแล้ว",
  processing: "กำลังดำเนินการ",
  completed: "สำเร็จ",
  cancelled: "ยกเลิก",
  unpaid: "ยังไม่ชำระ",
  pending: "รอตรวจสอบ",
  authorized: "อนุมัติวงเงิน",
  paid: "ชำระแล้ว",
  partially_refunded: "คืนเงินบางส่วน",
  refunded: "คืนเงินแล้ว",
  failed: "ไม่สำเร็จ",
  expired: "หมดอายุ",
  unfulfilled: "ยังไม่จัดส่ง",
  preparing: "เตรียมจัดส่ง",
  partially_shipped: "จัดส่งบางส่วน",
  shipped: "จัดส่งแล้ว",
  delivered: "ส่งถึงแล้ว",
};
export const orderLabel = (value: string) => orderLabels[value] ?? value;
export const orderMoney = (amount: number, currency = "THB") =>
  new Intl.NumberFormat("th-TH", { style: "currency", currency }).format(
    amount / 100,
  );

export function nextOrderTransition(order: OrderDetail) {
  if (!order.items.length) return null;
  if (order.orderStatus === "draft") return "pending_payment";
  if (order.orderStatus === "pending_payment") {
    const cod = order.payments.some(
      (p) =>
        p.method === "cod" &&
        !["failed", "cancelled", "expired"].includes(p.status),
    );
    return ["paid", "authorized"].includes(order.paymentStatus) || cod
      ? "confirmed"
      : null;
  }
  if (order.orderStatus === "confirmed") return "processing";
  if (
    order.orderStatus === "processing" &&
    ["paid", "partially_refunded"].includes(order.paymentStatus) &&
    order.fulfillmentStatus === "delivered"
  )
    return "completed";
  return null;
}

export function canCancelOrder(order: OrderDetail) {
  return (
    !["completed", "cancelled"].includes(order.orderStatus) &&
    !order.items.some((i) => i.fulfilledQuantity > 0) &&
    !order.shipments.some(
      (s) => !["cancelled", "delivery_failed", "returned"].includes(s.status),
    ) &&
    !order.cancellations.some((c) =>
      ["requested", "approved"].includes(c.status),
    )
  );
}
