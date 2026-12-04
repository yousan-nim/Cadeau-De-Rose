import Link from "next/link";
import type { DashboardData } from "@/modules/dashboard/schemas";
import { orderMoney } from "@/modules/orders/presentation";
import { OrderStatus } from "../orders/order-shared";
import { formatInventoryTimestamp } from "@/modules/inventory/format";
import { DashboardChart } from "./dashboard-chart";

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <article className="dashboard-metric">
      <p>{label}</p>
      <strong>{value}</strong>
      {detail ? <small>{detail}</small> : null}
    </article>
  );
}
const units = (value: number | null) =>
  value === null ? "ไม่ติดตามสต็อก" : `${value.toLocaleString("th-TH")} ชิ้น`;
const dateLabel = (value: string) => value.split("-").reverse().join("/");

export function DashboardView({ data }: { data: DashboardData }) {
  const financial = data.permissions.canViewFinancials;
  const money = (value: number | null) =>
    value === null ? "—" : orderMoney(value, data.currency);
  const queues: [keyof DashboardData["workQueue"], string, string | null][] = [
    ["draftOrders", "ฉบับร่าง", "draft"],
    ["pendingPaymentOrders", "รอชำระเงิน", "pending_payment"],
    ["confirmedOrders", "ยืนยันแล้ว", "confirmed"],
    ["processingOrders", "กำลังดำเนินการ", "processing"],
    ["awaitingShipmentOrders", "รอจัดส่ง", null],
    ["unfulfilledOrders", "ยังไม่จัดส่ง", null],
  ];
  return (
    <>
      <div className="dashboard-period">
        <p>
          ช่วงวันที่ {dateLabel(data.period.dateFrom)} –{" "}
          {dateLabel(data.period.dateTo)} · เวลาไทย
        </p>
        <p>
          ข้อมูล ณ{" "}
          <time dateTime={data.generatedAt}>
            {formatInventoryTimestamp(data.generatedAt)}
          </time>
        </p>
      </div>
      {data.includeDemo ? (
        <div className="alert" role="status">
          กำลังรวมข้อมูลจำลอง (Seed) และข้อมูลจริง
        </div>
      ) : null}
      <section aria-labelledby="dashboard-period-title">
        <h2 id="dashboard-period-title" className="dashboard-section-title">
          ภาพรวมในช่วงวันที่เลือก
        </h2>
        <div className="dashboard-metrics">
          <Metric
            label="คำสั่งซื้อสร้างใหม่"
            value={data.summary.ordersCreated.toLocaleString("th-TH")}
            detail="รวมฉบับร่างและรายการที่ยกเลิก"
          />
          <Metric
            label="คำสั่งซื้อที่สั่งแล้ว"
            value={data.summary.placedOrders.toLocaleString("th-TH")}
            detail="อิงวันที่สั่งซื้อ (placedAt)"
          />
          <Metric
            label="คำสั่งซื้อยกเลิก"
            value={data.summary.cancelledOrders.toLocaleString("th-TH")}
            detail="อิงวันที่ยกเลิก"
          />
        </div>
        {financial ? (
          <>
            <div className="dashboard-metrics dashboard-financials">
              <Metric
                label="เงินรับสำเร็จ"
                value={money(data.summary.paidAmount)}
              />
              <Metric
                label="เงินคืนสำเร็จ"
                value={money(data.summary.refundedAmount)}
              />
              <Metric
                label="เงินรับสุทธิ"
                value={money(data.summary.netReceivedAmount)}
                detail="เงินรับ − เงินคืน อาจติดลบได้"
              />
            </div>
            <p className="product-detail-note">
              ยอดรับรวมภาษีและค่าจัดส่งที่เก็บแล้ว เงินรับสุทธิไม่ใช่กำไร
            </p>
          </>
        ) : (
          <p className="product-detail-note">บัญชีนี้ไม่แสดงข้อมูลการเงิน</p>
        )}
      </section>
      <div
        className={`dashboard-charts ${financial ? "dashboard-charts-two" : ""}`}
      >
        <section className="product-detail-panel">
          <h2>คำสั่งซื้อรายวัน</h2>
          <DashboardChart daily={data.daily} />
        </section>
        {financial ? (
          <section className="product-detail-panel">
            <h2>เงินรับและเงินคืนรายวัน</h2>
            <DashboardChart daily={data.daily} financial />
          </section>
        ) : null}
      </div>
      <details className="dashboard-daily-table">
        <summary>ดูตัวเลขรายวัน ({data.daily.length} วัน)</summary>
        <div className="table-frame">
          <table>
            <caption className="sr-only">สรุปรายวันตามช่วงวันที่เลือก</caption>
            <thead>
              <tr>
                <th>วันที่</th>
                <th>สร้างใหม่</th>
                <th>สั่งซื้อแล้ว</th>
                <th>ยกเลิก</th>
                {financial ? (
                  <>
                    <th>เงินรับ</th>
                    <th>เงินคืน</th>
                    <th>รับสุทธิ</th>
                  </>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {data.daily.map((day) => (
                <tr key={day.date}>
                  <td>{dateLabel(day.date)}</td>
                  <td>{day.ordersCreated}</td>
                  <td>{day.placedOrders}</td>
                  <td>{day.cancelledOrders}</td>
                  {financial ? (
                    <>
                      <td>{money(day.paidAmount)}</td>
                      <td>{money(day.refundedAmount)}</td>
                      <td>{money(day.netReceivedAmount)}</td>
                    </>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <section
        className="dashboard-section"
        aria-labelledby="dashboard-work-title"
      >
        <div className="dashboard-section-heading">
          <div>
            <h2 id="dashboard-work-title">งานที่ต้องจัดการตอนนี้</h2>
            <p>สถานะปัจจุบัน ไม่ขึ้นกับช่วงวันที่ · แต่ละกลุ่มอาจซ้อนกัน</p>
          </div>
          <Link className="text-link" href="/admin/orders">
            ดูคำสั่งซื้อ
          </Link>
        </div>
        <div className="dashboard-work-grid">
          {queues.map(([key, label, status]) => (
            <Link
              key={key}
              href={
                status ? `/admin/orders?orderStatus=${status}` : "/admin/orders"
              }
              className="dashboard-work-card"
            >
              <span>{label}</span>
              <strong>{data.workQueue[key].toLocaleString("th-TH")}</strong>
            </Link>
          ))}
        </div>
      </section>
      <section
        className="dashboard-section"
        aria-labelledby="dashboard-stock-title"
      >
        <div className="dashboard-section-heading">
          <div>
            <h2 id="dashboard-stock-title">สต็อกปัจจุบัน</h2>
            <p>ยอดเฉพาะรายการที่ติดตามสต็อก ไม่ขึ้นกับช่วงวันที่</p>
          </div>
          <Link className="text-link" href="/admin/inventory">
            เปิดคลังสินค้า
          </Link>
        </div>
        <div className="dashboard-metrics">
          <Metric
            label="พร้อมขาย"
            value={units(data.inventory.quantityAvailable)}
          />
          <Metric label="ในคลัง" value={units(data.inventory.quantityOnHand)} />
          <Metric
            label="ถูกจอง"
            value={units(data.inventory.quantityReserved)}
          />
        </div>
        <div className="dashboard-stock-stats">
          <span>ติดตาม {data.inventory.trackedVariants} SKU</span>
          <span>ไม่ติดตาม {data.inventory.untrackedVariants} SKU</span>
          <span>ใกล้หมด {data.inventory.lowStockVariants} SKU</span>
          <span>หมดอย่างน้อยหนึ่งคลัง {data.inventory.outOfStockVariants} SKU</span>
        </div>
        {data.inventory.lowStockItems.length ? (
          <div className="table-frame">
            <table>
              <caption className="sr-only">
                รายการสต็อกใกล้หมด แยก SKU และคลัง
              </caption>
              <thead>
                <tr>
                  <th>สินค้า / SKU</th>
                  <th>คลัง</th>
                  <th>พร้อมขาย</th>
                  <th>ในคลัง / จอง</th>
                  <th>เกณฑ์ต่ำ</th>
                </tr>
              </thead>
              <tbody>
                {data.inventory.lowStockItems.map((item) => (
                  <tr key={item.inventoryItemId}>
                    <td>
                      <Link
                        className="text-link"
                        href={`/admin/products/${item.productId}`}
                      >
                        {item.productName}
                      </Link>
                      <small>{item.sku}</small>
                    </td>
                    <td>{item.locationName}</td>
                    <td>{item.quantityAvailable}</td>
                    <td>
                      {item.quantityOnHand} / {item.quantityReserved}
                    </td>
                    <td>{item.lowStockThreshold}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dashboard-empty">ไม่มีรายการใกล้หมดที่แสดง</p>
        )}
      </section>
      <section
        className="dashboard-section"
        aria-labelledby="dashboard-recent-title"
      >
        <div className="dashboard-section-heading">
          <div>
            <h2 id="dashboard-recent-title">คำสั่งซื้อล่าสุด</h2>
            <p>สร้างในช่วงวันที่เลือก สูงสุด 10 รายการ</p>
          </div>
          <Link className="text-link" href="/admin/orders">
            ดูทั้งหมด
          </Link>
        </div>
        {data.recentOrders.length ? (
          <div className="table-frame">
            <table>
              <caption className="sr-only">คำสั่งซื้อล่าสุดในช่วงวันที่เลือก</caption>
              <thead>
                <tr>
                  <th>คำสั่งซื้อ</th>
                  <th>ผู้รับ</th>
                  <th>สถานะ</th>
                  {financial ? <th>ยอดรวม</th> : null}
                  <th>วันที่สร้าง</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link
                        className="text-link"
                        href={`/admin/orders/${order.id}`}
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td>{order.customerName || "ไม่ระบุชื่อ"}</td>
                    <td>
                      <OrderStatus value={order.orderStatus} />
                      <small>
                        <OrderStatus value={order.paymentStatus} />
                      </small>
                      <small>
                        <OrderStatus value={order.fulfillmentStatus} />
                      </small>
                    </td>
                    {financial ? <td>{money(order.totalAmount)}</td> : null}
                    <td>
                      <time dateTime={order.createdAt}>
                        {formatInventoryTimestamp(order.createdAt)}
                      </time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dashboard-empty">ยังไม่มีคำสั่งซื้อในช่วงวันที่เลือก</p>
        )}
      </section>
      <section
        className="dashboard-section"
        aria-labelledby="dashboard-top-title"
      >
        <div className="dashboard-section-heading">
          <div>
            <h2 id="dashboard-top-title">สินค้าขายดี</h2>
            <p>ออเดอร์ที่สั่งในช่วงวันที่และยืนยันแล้ว · จำนวนสุทธิหลังหักยกเลิกและคืนเงิน</p>
          </div>
        </div>
        {data.topProducts.length ? (
          <div className="table-frame">
            <table>
              <caption className="sr-only">สินค้าขายดีสูงสุด 5 รายการ</caption>
              <thead>
                <tr>
                  <th>อันดับ</th>
                  <th>สินค้า</th>
                  <th>จำนวนสุทธิ (ชิ้น)</th>
                </tr>
              </thead>
              <tbody>
                {data.topProducts.map((product, index) => (
                  <tr key={product.productId}>
                    <td>{index + 1}</td>
                    <td>
                      <Link
                        className="text-link"
                        href={`/admin/products/${product.productId}`}
                      >
                        {product.productName}
                      </Link>
                    </td>
                    <td>{product.quantitySold.toLocaleString("th-TH")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dashboard-empty">ยังไม่มีสินค้าขายดีในช่วงวันที่เลือก</p>
        )}
      </section>
    </>
  );
}
