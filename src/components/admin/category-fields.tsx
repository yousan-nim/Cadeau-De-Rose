import {
  filterCategoryParentOptions,
  requiredParentLevel,
} from "@/modules/catalog/categories";
import type {
  Category,
  CategoryLevel,
  CategoryTranslation,
} from "@/modules/catalog/types";

export type CategoryParentOption = {
  id: string;
  label: string;
  level: CategoryLevel;
};

export function CategoryBasicFields({
  parentOptions,
  category,
  level,
  parentId,
  onLevelChange,
  onParentIdChange,
}: Readonly<{
  parentOptions: CategoryParentOption[];
  category?: Category;
  level: CategoryLevel;
  parentId: string;
  onLevelChange: (level: CategoryLevel) => void;
  onParentIdChange: (parentId: string) => void;
}>) {
  const status = category?.status === "archived" ? "draft" : category?.status;
  const parentLevel = requiredParentLevel(level);
  const allowedParents = filterCategoryParentOptions(parentOptions, level);

  return (
    <section className="form-section" aria-labelledby="category-basic-heading">
      <div className="form-section-heading">
        <p className="section-number">01</p>
        <div>
          <h2 id="category-basic-heading">โครงสร้างหมวดหมู่</h2>
          <p>กำหนดระดับ รหัส หมวดแม่ และสถานะการเผยแพร่</p>
        </div>
      </div>

      <div className="form-grid form-grid-two">
        {!category ? (
          <div className="form-field">
            <label htmlFor="level">ระดับ Category *</label>
            <select
              id="level"
              name="level"
              value={level}
              onChange={(event) =>
                onLevelChange(event.target.value as CategoryLevel)
              }
              required
            >
              <option value="A">A — หมวดหลัก</option>
              <option value="B">B — หมวดย่อย</option>
              <option value="C">C — ประเภทสินค้า</option>
            </select>
          </div>
        ) : null}

        {parentLevel ? (
          <div className="form-field">
            <label htmlFor="parentId">หมวดแม่ระดับ {parentLevel} *</label>
            <select
              id="parentId"
              name="parentId"
              value={parentId}
              onChange={(event) => onParentIdChange(event.target.value)}
              required
            >
              <option value="" disabled>
                เลือก Category ระดับ {parentLevel}
              </option>
              {allowedParents.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            <small>
              Level {level} อยู่ภายใต้ Category ระดับ {parentLevel} เท่านั้น
            </small>
          </div>
        ) : null}
        <div className="form-field">
          <label htmlFor="code">รหัสหมวดหมู่ *</label>
          <input
            id="code"
            name="code"
            placeholder="evening-dresses"
            pattern="[a-z0-9_-]+"
            minLength={2}
            maxLength={80}
            defaultValue={category?.code}
            disabled={Boolean(category)}
            required
          />
          <small>ใช้ a–z, 0–9, _ หรือ - และแก้ภายหลังไม่ได้</small>
        </div>
        <div className="form-field form-field-wide">
          <label htmlFor="status">สถานะ *</label>
          <select
            id="status"
            name="status"
            defaultValue={status ?? "draft"}
            required
          >
            <option value="draft">ฉบับร่าง — ยังไม่แสดงหน้าร้าน</option>
            <option value="active">เผยแพร่ — แสดงหน้าร้านทันที</option>
          </select>
        </div>
      </div>
    </section>
  );
}

export function LocalizedCategoryFields({
  locale,
  language,
  number,
  initialValue,
}: Readonly<{
  locale: "thai" | "english";
  language: string;
  number: string;
  initialValue?: CategoryTranslation | null;
}>) {
  const slugExample = locale === "thai" ? "เดรส" : "dresses";

  return (
    <section className="form-section" aria-labelledby={`${locale}-heading`}>
      <div className="form-section-heading">
        <p className="section-number">{number}</p>
        <div>
          <h2 id={`${locale}-heading`}>เนื้อหาภาษา{language}</h2>
          <p>ชื่อ URL และ SEO ที่ลูกค้าจะเห็นในหน้าร้าน</p>
        </div>
      </div>

      <div className="form-grid form-grid-two">
        <div className="form-field">
          <label htmlFor={`${locale}Name`}>ชื่อหมวดหมู่ *</label>
          <input
            id={`${locale}Name`}
            name={`${locale}Name`}
            maxLength={160}
            defaultValue={initialValue?.name}
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor={`${locale}Slug`}>Slug *</label>
          <input
            id={`${locale}Slug`}
            name={`${locale}Slug`}
            placeholder={slugExample}
            maxLength={180}
            defaultValue={initialValue?.slug}
            required
          />
          <small>ใช้ตัวอักษร ตัวเลข และขีดกลาง (-)</small>
        </div>
        <div className="form-field form-field-wide">
          <label htmlFor={`${locale}Description`}>คำอธิบาย</label>
          <textarea
            id={`${locale}Description`}
            name={`${locale}Description`}
            rows={4}
            maxLength={10_000}
            defaultValue={initialValue?.description}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`${locale}SeoTitle`}>SEO title</label>
          <input
            id={`${locale}SeoTitle`}
            name={`${locale}SeoTitle`}
            maxLength={200}
            defaultValue={initialValue?.seoTitle ?? ""}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`${locale}SeoDescription`}>SEO description</label>
          <textarea
            id={`${locale}SeoDescription`}
            name={`${locale}SeoDescription`}
            rows={3}
            maxLength={500}
            defaultValue={initialValue?.seoDescription ?? ""}
          />
        </div>
      </div>
    </section>
  );
}
