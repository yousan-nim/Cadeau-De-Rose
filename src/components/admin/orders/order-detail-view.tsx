import Image from "next/image";
import Link from "next/link";
import type { OrderDetail } from "@/modules/orders/schemas";
import { orderLabel, orderMoney } from "@/modules/orders/presentation";
import { formatInventoryTimestamp } from "@/modules/inventory/format";
import { productMediaUrl } from "@/modules/catalog/product-detail";
import { OrderStatus } from "./order-shared";

function RelatedRecords({
  title,
  records,
  currency,
  empty,
}: {
  title: string;
  records: OrderDetail["payments"];
  currency: string;
  empty: string;
}) {
  return (
    <section className="product-detail-panel product-detail-section">
      <h2>
        {title} ({records.length})
      </h2>
      {records.length ? (
        records.map((record) => (
          <article className="order-related-record" key={record.id}>
            <div className="order-record-heading">
              <OrderStatus value={record.status} />
              {record.createdAt ? (
                <time dateTime={record.createdAt}>
                  {formatInventoryTimestamp(record.createdAt)}
                </time>
              ) : null}
            </div>
            {record.method ? <p>วิธีชำระ: {record.method}</p> : null}
            {record.amount !== undefined ? (
              <p>จำนวนเงิน: {orderMoney(record.amount, currency)}</p>
            ) : null}
            {record.trackingNumber ? (
              <p>
                เลขพัสดุ: {record.carrierCode} {record.trackingNumber}
              </p>
            ) : null}
            {record.reasonDetail ? <p>{record.reasonDetail}</p> : null}
            {record.refundRequired ? (
              <p className="form-error">ต้องดำเนินการคืนเงินต่อ</p>
            ) : null}
            {[
              ["transactions", "ธุรกรรม"],
              ["items", "รายการที่เกี่ยวข้อง"],
              ["events", "เหตุการณ์จัดส่ง"],
            ].map(([key, label]) => {
              const entries =
                record[key as "transactions" | "items" | "events"];
              return entries?.length ? (
                <details key={key}>
                  <summary>
                    {label} ({entries.length})
                  </summary>
                  <ul className="order-related-lines">
                    {entries.map((entry, index) => (
                      <li key={index}>
                        {[
                          entry.type,
                          entry.transactionType,
                          entry.status,
                          entry.description,
                          entry.reason,
                          entry.quantity !== undefined
                            ? `จำนวน ${entry.quantity}`
                            : null,
                          typeof entry.amount === "number"
                            ? orderMoney(entry.amount, currency)
                            : null,
                          typeof entry.createdAt === "string"
                            ? formatInventoryTimestamp(entry.createdAt)
                            : typeof entry.occurredAt === "string"
                              ? formatInventoryTimestamp(entry.occurredAt)
                              : null,
                        ]
                          .filter((v) => typeof v === "string")
                          .join(" · ") || "รายละเอียดรายการบันทึกแล้ว"}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null;
            })}
          </article>
        ))
      ) : (
        <p className="table-muted">{empty}</p>
      )}
    </section>
  );
}

export function OrderDetailView({
  order,
  storageBaseUrl,
}: {
  order: OrderDetail;
  storageBaseUrl?: string;
}) {
  const money = (amount: number) => orderMoney(amount, order.currency);
  const totals: [string, number][] = [
    ["ยอดสินค้าก่อนภาษี", order.subtotalAmount],
    ["ส่วนลดรายการสินค้า", -order.itemDiscountAmount],
    ["ส่วนลดคำสั่งซื้อ", -order.orderDiscountAmount],
    ["ค่าจัดส่ง", order.shippingAmount],
    ["ส่วนลดค่าจัดส่ง", -order.shippingDiscountAmount],
    ["ภาษี", order.taxAmount],
    ["ยอดรวม", order.totalAmount],
    ["รับชำระแล้ว", order.paidAmount],
    ["คืนเงินแล้ว", order.refundedAmount],
    ["ค้างชำระ", order.outstandingAmount],
  ];
  return (
    <>
      <section className="product-detail-panel product-detail-section">
        <h2>
          รายการสินค้า (
          {order.items.reduce((total, item) => total + item.quantity, 0)} ชิ้น)
        </h2>
        <div className="table-frame">
          <table>
            <caption className="sr-only">สินค้าที่สั่งซื้อ</caption>
            <thead>
              <tr>
                <th>สินค้า / SKU</th>
                <th>ราคาต่อชิ้น</th>
                <th>จำนวน</th>
                <th>ภาษี</th>
                <th>ยอดรวม</th>
                <th>จัดส่ง / คงเหลือ</th>
                <th>ยกเลิก / คืน / คืนเงิน</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => {
                const url = item.imageUrl
                  ? productMediaUrl(
                      {
                        id: item.id,
                        ...(item.imageUrl.startsWith("https://")
                          ? { url: item.imageUrl }
                          : { storagePath: item.imageUrl }),
                      },
                      storageBaseUrl,
                    )
                  : null;
                return (
                  <tr key={item.id}>
                    <td>
                      <div className="inventory-product-cell">
                        {url ? (
                          <Image
                            unoptimized
                            src={url}
                            alt={item.productName}
                            width={56}
                            height={70}
                          />
                        ) : null}
                        <div>
                          {item.productId ? (
                            <Link
                              className="text-link"
                              href={`/admin/products/${item.productId}`}
                            >
                              {item.productName}
                            </Link>
                          ) : (
                            <strong>{item.productName}</strong>
                          )}
                          <small>
                            {item.variantName} · {item.sku}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{money(item.unitPriceAmount)}</td>
                    <td>{item.quantity}</td>
                    <td>{money(item.taxAmount)}</td>
                    <td>
                      {money(item.totalAmount)}
                      {item.discountAmount > 0 ? (
                        <small>ส่วนลด {money(item.discountAmount)}</small>
                      ) : null}
                    </td>
                    <td>
                      {item.fulfilledQuantity} / {item.remainingToFulfill}
                      <small>จำนวนที่จัดส่งได้ {item.fulfillableQuantity}</small>
                    </td>
                    <td>
                      {item.cancelledQuantity} / {item.returnedQuantity} /{" "}
                      {item.refundedQuantity}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <div className="product-detail-layout product-detail-section">
        <section className="product-detail-panel">
          <h2>ลูกค้าและคำสั่งซื้อ</h2>
          <dl className="product-detail-facts">
            <div>
              <dt>โทรศัพท์</dt>
              <dd>{order.contactPhone}</dd>
            </div>
            <div>
              <dt>อีเมล</dt>
              <dd>{order.contactEmail || "—"}</dd>
            </div>
            <div>
              <dt>ช่องทาง</dt>
              <dd>{order.sourceChannel || "—"}</dd>
            </div>
            <div>
              <dt>ภาษา</dt>
              <dd>{order.locale}</dd>
            </div>
            <div>
              <dt>วันที่สร้าง</dt>
              <dd>{formatInventoryTimestamp(order.createdAt)}</dd>
            </div>
            <div>
              <dt>วันที่สั่ง</dt>
              <dd>
                {order.placedAt
                  ? formatInventoryTimestamp(order.placedAt)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>แก้ไขล่าสุด</dt>
              <dd>{formatInventoryTimestamp(order.updatedAt)}</dd>
            </div>
            <div>
              <dt>จองถึงเวลา</dt>
              <dd>
                {order.expiresAt
                  ? formatInventoryTimestamp(order.expiresAt)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>หมายเหตุลูกค้า</dt>
              <dd className="product-detail-copy">
                {order.customerNote || "—"}
              </dd>
            </div>
          </dl>
        </section>
        <section className="product-detail-panel">
          <h2>สรุปยอดเงิน</h2>
          <dl className="product-detail-facts">
            {totals.map(([label, amount]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{money(amount)}</dd>
              </div>
            ))}
          </dl>
          <p className="product-detail-note">
            ราคาและภาษีใช้ยอดจากระบบ ไม่คำนวณซ้ำบนหน้าบ้าน
          </p>
        </section>
        {order.addresses.map((address) => (
          <section className="product-detail-panel" key={address.addressType}>
            <h2>
              {address.addressType === "shipping" ? "ที่อยู่จัดส่ง" : "ที่อยู่ใบกำกับภาษี"}
            </h2>
            <p>
              <strong>{address.recipientName}</strong>
              <br />
              {address.phone}
            </p>
            <p>
              {address.addressLine1}
              <br />
              {address.addressLine2}
              <br />
              {address.subdistrict} {address.district} {address.province}{" "}
              {address.postalCode} {address.countryCode}
            </p>
            {address.companyName ? <p>{address.companyName}</p> : null}
            {address.taxId ? (
              <p>
                เลขผู้เสียภาษี {address.taxId} · สาขา {address.branchNumber || "—"}
              </p>
            ) : null}
          </section>
        ))}
      </div>
      {!order.addresses.some((a) => a.addressType === "shipping") ? (
        <div className="alert product-detail-section">
          ยังไม่มีที่อยู่จัดส่ง หากเป็นสินค้าที่ต้องจัดส่งให้เพิ่มก่อนเปลี่ยนเป็นรอชำระเงิน
        </div>
      ) : null}
      <div className="product-detail-layout product-detail-section">
        <section className="product-detail-panel">
          <h2>รายละเอียดส่วนลด</h2>
          {order.discounts.length ? (
            order.discounts.map((d) => (
              <p key={d.id}>
                {d.nameSnapshot} {d.codeSnapshot || ""} · {money(d.amount)}
              </p>
            ))
          ) : (
            <p className="table-muted">ไม่มีรายการส่วนลด</p>
          )}
        </section>
        <section className="product-detail-panel">
          <h2>รายละเอียดภาษี</h2>
          {order.taxes.length ? (
            order.taxes.map((tax) => (
              <p key={tax.id}>
                {tax.taxName} {tax.taxRate}% · {money(tax.taxAmount)} ·{" "}
                {tax.isInclusive ? "รวมภาษี" : "ภาษีเพิ่ม"}
              </p>
            ))
          ) : (
            <p className="table-muted">ไม่มีรายการภาษี</p>
          )}
        </section>
      </div>
      <section className="product-detail-panel product-detail-section">
        <h2>หมายเหตุ ({order.notes.length})</h2>
        {order.notes.length ? (
          order.notes.map((note) => (
            <article className="order-related-record" key={note.id}>
              <p className="product-detail-copy">{note.body}</p>
              <small>
                {note.isCustomerVisible ? "ลูกค้าเห็นได้" : "ภายใน"} ·{" "}
                {note.authorType} · {formatInventoryTimestamp(note.createdAt)}
              </small>
            </article>
          ))
        ) : (
          <p className="table-muted">ยังไม่มีหมายเหตุ</p>
        )}
      </section>
      <section className="product-detail-panel product-detail-section">
        <h2>ประวัติสถานะ</h2>
        {order.statusHistory.length ? (
          <ol className="order-timeline">
            {order.statusHistory.map((entry) => (
              <li key={entry.id}>
                <time dateTime={entry.createdAt}>
                  {formatInventoryTimestamp(entry.createdAt)}
                </time>
                <p>
                  {entry.statusType} ·{" "}
                  {entry.fromStatus ? orderLabel(entry.fromStatus) : "เริ่มต้น"} →{" "}
                  {orderLabel(entry.toStatus)}
                </p>
                {entry.note ? <p>{entry.note}</p> : null}
              </li>
            ))}
          </ol>
        ) : (
          <p>ยังไม่มีประวัติ</p>
        )}
      </section>
      <RelatedRecords
        title="การชำระเงิน"
        records={order.payments}
        currency={order.currency}
        empty="ไม่มีรายการที่แสดงได้ตามสิทธิ์ของคุณ ไม่ได้ยืนยันว่าไม่มีการชำระเงิน"
      />
      <RelatedRecords
        title="รายการคืนเงิน"
        records={order.refunds}
        currency={order.currency}
        empty="ไม่มีรายการที่แสดงได้ตามสิทธิ์ของคุณ"
      />
      <RelatedRecords
        title="พัสดุ"
        records={order.shipments}
        currency={order.currency}
        empty="ไม่มีรายการพัสดุที่แสดงได้"
      />
      <RelatedRecords
        title="ประวัติยกเลิก"
        records={order.cancellations}
        currency={order.currency}
        empty="ไม่มีประวัติยกเลิก"
      />
    </>
  );
}
