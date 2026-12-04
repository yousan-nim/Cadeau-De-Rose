export type ProductCategoryOption = {
  id: string;
  label: string;
};

export function ProductBasicFields({
  categoryOptions,
  number = "01",
}: Readonly<{ categoryOptions: ProductCategoryOption[]; number?: string }>) {
  const hasCategoryOptions = categoryOptions.length > 0;

  return (
    <section className="form-section" aria-labelledby="product-basic-heading">
      <div className="form-section-heading">
        <p className="section-number">{number}</p>
        <div>
          <h2 id="product-basic-heading">ข้อมูลสำหรับจัดการสินค้า</h2>
          <p>รหัสภายใน, SKU และราคาขายเริ่มต้น</p>
        </div>
      </div>

      <div className="form-grid form-grid-two">
        <div className="form-field form-field-wide">
          <label htmlFor="internalName">ชื่อภายใน *</label>
          <input
            id="internalName"
            name="internalName"
            maxLength={200}
            required
          />
          <small>ใช้ค้นหาในหลังบ้าน ลูกค้าจะไม่เห็นชื่อนี้</small>
        </div>
        <div className="form-field form-field-wide">
          <label htmlFor="categoryId">หมวดหมู่สินค้า *</label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue=""
            disabled={!hasCategoryOptions}
            required
          >
            <option value="" disabled>
              {hasCategoryOptions
                ? "เลือกหมวดหมู่ปลายทาง"
                : "ยังไม่มีหมวดหมู่ปลายทางที่เปิดใช้งาน"}
            </option>
            {categoryOptions.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
          <small>
            {hasCategoryOptions
              ? "เลือกได้เฉพาะหมวดหมู่ปลายทางที่เผยแพร่แล้ว"
              : "กรุณาสร้างหรือเผยแพร่หมวดหมู่ปลายทางก่อนเพิ่มสินค้า"}
          </small>
        </div>
        <div className="form-field">
          <label htmlFor="productCode">รหัสสินค้า *</label>
          <input
            id="productCode"
            name="productCode"
            placeholder="CDR-DRESS-001"
            pattern="[A-Za-z0-9_-]+"
            maxLength={64}
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor="productType">ประเภทสินค้า</label>
          <input
            id="productType"
            name="productType"
            placeholder="dress"
            maxLength={80}
          />
        </div>
        <div className="form-field">
          <label htmlFor="sku">SKU เริ่มต้น *</label>
          <input
            id="sku"
            name="sku"
            placeholder="CDR-DRESS-001-ONE"
            pattern="[A-Za-z0-9_-]+"
            maxLength={64}
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor="priceBaht">ราคา (บาท) *</label>
          <input
            id="priceBaht"
            name="priceBaht"
            type="text"
            inputMode="decimal"
            placeholder="1290.00"
            pattern="[0-9]+([.][0-9]{1,2})?"
            required
          />
        </div>
        <div className="form-field form-field-wide">
          <label htmlFor="status">สถานะ *</label>
          <select id="status" name="status" defaultValue="draft" required>
            <option value="draft">ฉบับร่าง — ยังไม่แสดงหน้าร้าน</option>
            <option value="active">เผยแพร่ — แสดงหน้าร้านทันที</option>
          </select>
          <small>
            การเผยแพร่ต้องมีรูปอย่างน้อย 1 รูป และรายละเอียดสินค้าครบทั้งไทยและอังกฤษ โดย SKU
            เริ่มต้นจะใช้เป็นตัวเลือกขายตัวแรก
          </small>
        </div>
      </div>
    </section>
  );
}

export function LocalizedProductFields({
  locale,
  language,
  number,
}: Readonly<{ locale: "thai" | "english"; language: string; number: string }>) {
  return (
    <section className="form-section" aria-labelledby={`${locale}-heading`}>
      <div className="form-section-heading">
        <p className="section-number">{number}</p>
        <div>
          <h2 id={`${locale}-heading`}>เนื้อหาภาษา{language}</h2>
          <p>ข้อมูลที่ลูกค้าเห็นในหน้าสินค้า</p>
        </div>
      </div>

      <div className="form-grid form-grid-two">
        <div className="form-field">
          <label htmlFor={`${locale}Name`}>ชื่อสินค้า *</label>
          <input
            id={`${locale}Name`}
            name={`${locale}Name`}
            maxLength={200}
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor={`${locale}Slug`}>Slug *</label>
          <input
            id={`${locale}Slug`}
            name={`${locale}Slug`}
            placeholder={locale === "thai" ? "เสื้อยืดคลาสสิก" : "classic-t-shirt"}
            maxLength={160}
            required
          />
        </div>
        <div className="form-field form-field-wide">
          <label htmlFor={`${locale}ShortDescription`}>คำอธิบายสั้น</label>
          <textarea
            id={`${locale}ShortDescription`}
            name={`${locale}ShortDescription`}
            rows={2}
            maxLength={500}
          />
        </div>
        <div className="form-field form-field-wide">
          <label htmlFor={`${locale}Description`}>รายละเอียดสินค้า</label>
          <textarea
            id={`${locale}Description`}
            name={`${locale}Description`}
            rows={6}
            maxLength={10_000}
          />
        </div>
      </div>
    </section>
  );
}
