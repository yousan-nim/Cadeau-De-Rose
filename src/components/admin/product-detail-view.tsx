import Image from "next/image";
import { ProductStock } from "./product-stock";
import { VariantHistoryButton } from "./variant-history-button";
import {
  productMediaUrl,
  variantOptionLabel,
  type ProductDetail,
} from "@/modules/catalog/product-detail";

const statuses = { draft: "ฉบับร่าง", active: "เผยแพร่", archived: "เก็บถาวร" };
const date = (value?: string | null) =>
  value
    ? new Intl.DateTimeFormat("th-TH", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Bangkok",
      }).format(new Date(value))
    : "—";
const price = (amount: number | null | undefined, currency: string) =>
  amount == null
    ? "—"
    : new Intl.NumberFormat("th-TH", { style: "currency", currency }).format(
        amount / 100,
      );

function Facts({
  entries,
}: {
  entries: [string, string | number | null | undefined][];
}) {
  return (
    <dl className="product-detail-facts">
      {entries.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProductDetailView({
  product,
  referenceNames = {},
}: {
  product: ProductDetail;
  referenceNames?: Record<string, string>;
}) {
  const referenceName = (id?: string | null) =>
    id ? referenceNames[id] || "ยังไม่มีข้อมูลชื่อ" : "—";
  return (
    <>
      <header className="admin-page-header">
        <div>
          <p className="eyebrow">Product details / {product.productCode}</p>
          <h1>{product.thai?.name || product.internalName}</h1>
          <p>{product.english?.name || product.internalName}</p>
        </div>
        <span className={`status status-${product.status}`}>
          {statuses[product.status]}
        </span>
      </header>
      <section
        className="product-detail-panel product-stock-summary"
        aria-label="ยอดสต็อกรวมสินค้า"
      >
        <h2>เหลือพร้อมขายรวมสินค้า</h2>
        <ProductStock inventory={product.inventory} />
        <p className="product-detail-note">ยอดรวมจาก variants ที่ยังไม่เก็บถาวร</p>
      </section>
      <div className="product-detail-layout">
        <section className="product-detail-panel">
          <h2>รูปสินค้า</h2>
          {product.media.length ? (
            <div className="product-detail-gallery">
              {product.media.map((item, index) => {
                const url = productMediaUrl(item);
                return (
                  <figure key={item.id}>
                    {url ? (
                      <Image
                        unoptimized
                        src={url}
                        width={600}
                        height={750}
                        alt={
                          item.thaiAltText ||
                          item.englishAltText ||
                          `${product.internalName} ${index + 1}`
                        }
                      />
                    ) : (
                      <div className="product-detail-image-placeholder">
                        ยังไม่มีรูปตัวอย่าง
                      </div>
                    )}
                    <figcaption>
                      {item.thaiAltText ||
                        item.englishAltText ||
                        `รูปที่ ${index + 1}`}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          ) : (
            <p className="table-muted">ยังไม่มีรูปสินค้า</p>
          )}
        </section>
        <section className="product-detail-panel">
          <h2>ข้อมูลสินค้า</h2>
          <Facts
            entries={[
              ["รหัสสินค้า", product.productCode],
              ["ชื่อภายใน", product.internalName],
              ["ประเภท", product.productType],
              ["แสดงในการค้นหา", product.searchable ? "เปิดใช้งาน" : "ปิดใช้งาน"],
              ["หมวดหมู่หลัก", referenceName(product.categoryId)],
              ["แบรนด์", referenceName(product.brandId)],
              ["ตารางไซซ์", referenceName(product.sizeGuideId)],
              ["เริ่มเผยแพร่", date(product.publishedAt)],
              ["สิ้นสุดเผยแพร่", date(product.unpublishedAt)],
            ]}
          />
        </section>
        {(["thai", "english"] as const).map((locale) => (
          <section
            className="product-detail-panel"
            key={locale}
            lang={locale === "thai" ? "th" : "en"}
          >
            <h2>{locale === "thai" ? "เนื้อหาภาษาไทย" : "English content"}</h2>
            {product[locale] ? (
              <>
                <Facts
                  entries={[
                    ["ชื่อสินค้า / Name", product[locale].name],
                    ["Slug", product[locale].slug],
                  ]}
                />
                <h3>คำอธิบายสั้น / Short description</h3>
                <p className="product-detail-copy">
                  {product[locale].shortDescription || "—"}
                </p>
                <h3>รายละเอียด / Description</h3>
                <p className="product-detail-copy">
                  {product[locale].description || "—"}
                </p>
              </>
            ) : (
              <p>ยังไม่มีคำแปล</p>
            )}
          </section>
        ))}
      </div>
      <section className="product-detail-section">
        <h2>ตัวเลือกสินค้า</h2>
        {product.options.length ? (
          <div className="product-detail-options">
            {[...product.options]
              .sort((a, b) => a.position - b.position)
              .map((option) => (
                <div className="product-detail-panel" key={option.id}>
                  <h3>
                    {option.translations.find((t) => t.locale === "th")?.name ||
                      option.code}
                  </h3>
                  <div className="product-option-values">
                    {[...option.values]
                      .sort((a, b) => a.position - b.position)
                      .map((value) => (
                        <span key={value.id}>
                          {value.translations.find((t) => t.locale === "th")
                            ?.name || value.code}
                        </span>
                      ))}
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <p className="table-muted">สินค้านี้ไม่มีตัวเลือกสีหรือไซซ์</p>
        )}
      </section>
      <section className="product-detail-section">
        <h2>
          Variants / SKU <small>({product.variants.length})</small>
        </h2>
        {product.variants.length ? (
          <div className="table-frame">
            <table>
              <caption className="sr-only">ตัวเลือกขายทั้งหมดของสินค้า</caption>
              <thead>
                <tr>
                  <th>SKU / ตัวเลือก</th>
                  <th>ราคา</th>
                  <th>ราคาเปรียบเทียบ</th>
                  <th>เหลือพร้อมขาย</th>
                  <th>สถานะ</th>
                  <th>น้ำหนัก / จัดส่ง</th>
                  <th>บาร์โค้ด</th>
                  <th>ประวัติสต็อก</th>
                </tr>
              </thead>
              <tbody>
                {[...product.variants]
                  .sort((a, b) => a.position - b.position)
                  .map((variant) => (
                    <tr key={variant.id}>
                      <td>
                        <strong>{variant.sku}</strong>
                        <small>
                          {variantOptionLabel(product, variant.optionValueIds)}
                        </small>
                      </td>
                      <td>{price(variant.priceAmount, variant.currency)}</td>
                      <td>
                        {price(variant.compareAtAmount, variant.currency)}
                      </td>
                      <td>
                        <ProductStock inventory={variant.inventory} />
                      </td>
                      <td>
                        <span className={`status status-${variant.status}`}>
                          {statuses[variant.status as keyof typeof statuses] ||
                            variant.status}
                        </span>
                      </td>
                      <td>
                        {variant.weightGrams == null
                          ? "—"
                          : `${variant.weightGrams} กรัม`}
                        <small>
                          {variant.requiresShipping ? "ต้องจัดส่ง" : "ไม่ต้องจัดส่ง"}
                        </small>
                      </td>
                      <td>{variant.barcode || "—"}</td>
                      <td>
                        <VariantHistoryButton
                          variantId={variant.id}
                          sku={variant.sku}
                        />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="table-muted">ยังไม่มี variant</p>
        )}
        <p className="product-detail-note">
          ยอดสต็อก ณ เวลาโหลดข้อมูล โหลดหน้าใหม่หลังปรับสต็อกเพื่อดูยอดล่าสุด
        </p>
      </section>
      <section className="product-detail-section product-detail-panel">
        <h2>ข้อมูลเพิ่มเติม</h2>
        <Facts
          entries={[
            [
              "หมวดหมู่เพิ่มเติม",
              product.additionalCategoryIds.map(referenceName).join(", ") ||
                "—",
            ],
            [
              "Collections",
              product.collectionIds?.map(referenceName).join(", ") || "—",
            ],
            ["Tags", product.tagIds.join(", ") || "—"],
            ["สร้างเมื่อ", date(product.createdAt)],
            ["แก้ไขล่าสุด", date(product.updatedAt)],
            ["เวอร์ชัน", product.version],
          ]}
        />
      </section>
    </>
  );
}
