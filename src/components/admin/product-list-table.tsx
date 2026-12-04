import Link from "next/link";
import { ProductStock } from "./product-stock";
import { InventoryProductImage } from "./inventory-product-image";

import type { AdminProductListItem } from "@/modules/catalog/types";

const moneyFormatters = new Map<string, Intl.NumberFormat>();
const updatedAtFormatter = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

const statusLabels: Record<AdminProductListItem["status"], string> = {
  active: "เผยแพร่",
  draft: "ฉบับร่าง",
  archived: "เก็บถาวร",
};

function formatMoney(amount: number, currency: string) {
  let formatter = moneyFormatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("th-TH", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
    });
    moneyFormatters.set(currency, formatter);
  }
  return formatter.format(amount / 100);
}

export function ProductListTable({
  products,
  storageBaseUrl,
}: Readonly<{ products: AdminProductListItem[]; storageBaseUrl?: string }>) {
  return (
    <div className="table-frame">
      <table className="product-list-table">
        <caption className="sr-only">รายการสินค้าใน catalog</caption>
        <thead>
          <tr>
            <th>สินค้า</th>
            <th>SKU แรก</th>
            <th>ราคาเริ่มต้น</th>
            <th>จำนวน Variants</th>
            <th>เหลือพร้อมขาย</th>
            <th>สถานะ</th>
            <th>แก้ไขล่าสุด</th>
            <th aria-label="การทำงาน" />
          </tr>
        </thead>
        <tbody>
          {products.map((product) => {
            const sku = product.firstSku ?? product.sku;
            const price = product.minimumPriceAmount ?? product.priceAmount;

            return (
              <tr key={product.id}>
                <td>
                  <div className="inventory-product-cell">
                    <InventoryProductImage
                      productId={product.id}
                      sku={product.internalName}
                      primaryImageUrl={product.primaryImageUrl}
                      storageBaseUrl={storageBaseUrl}
                    />
                    <div>
                      <strong>{product.internalName}</strong>
                      <small>{product.productCode}</small>
                    </div>
                  </div>
                </td>
                <td>{sku ?? <span className="table-muted">ยังไม่มี SKU</span>}</td>
                <td>
                  {price === null ? (
                    <span className="table-muted">ยังไม่กำหนดราคา</span>
                  ) : (
                    formatMoney(price, product.currency)
                  )}
                </td>
                <td>
                  <span className="product-variant-count">
                    <strong>
                      {product.variantCount.toLocaleString("th-TH")}
                    </strong>{" "}
                    SKU
                  </span>
                </td>
                <td>
                  <ProductStock inventory={product.inventory} />
                </td>
                <td>
                  <span className={`status status-${product.status}`}>
                    {statusLabels[product.status]}
                  </span>
                </td>
                <td>
                  <time dateTime={product.updatedAt}>
                    {updatedAtFormatter.format(new Date(product.updatedAt))}
                  </time>
                </td>
                <td>
                  <Link
                    className="text-link"
                    href={`/admin/products/${encodeURIComponent(product.id)}`}
                  >
                    ดู
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
