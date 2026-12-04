import Link from "next/link";
import type { OrderAddress } from "@/modules/orders/schemas";
import { orderLabel } from "@/modules/orders/presentation";

export function OrderStatus({ value }: { value: string }) {
  return (
    <span
      className={`status status-${value === "paid" || value === "completed" || value === "confirmed" ? "active" : value === "cancelled" ? "archived" : "draft"}`}
    >
      {orderLabel(value)}
    </span>
  );
}
export function OrderPagination({
  data,
  query,
}: {
  data: {
    meta: {
      pagination: { page: number; totalPages: number; totalItems: number };
    };
    links: { next: string | null; previous: string | null };
  };
  query: string;
}) {
  const { page, totalPages, totalItems } = data.meta.pagination;
  const path = (page: number) => {
    const params = new URLSearchParams(query);
    params.set("page", String(page));
    return `/admin/orders?${params}`;
  };
  return (
    <nav className="product-pagination" aria-label="หน้าคำสั่งซื้อ">
      <span>
        {totalItems.toLocaleString("th-TH")} คำสั่งซื้อ · หน้า{" "}
        {totalPages ? page : 0} / {totalPages}
      </span>
      {data.links.previous ? (
        <Link className="button button-secondary" href={path(page - 1)}>
          ก่อนหน้า
        </Link>
      ) : (
        <span className="button button-secondary is-disabled">ก่อนหน้า</span>
      )}
      {data.links.next ? (
        <Link className="button button-secondary" href={path(page + 1)}>
          ถัดไป
        </Link>
      ) : (
        <span className="button button-secondary is-disabled">ถัดไป</span>
      )}
    </nav>
  );
}

export const addressFields = [
  ["recipientName", "ชื่อผู้รับ", true],
  ["phone", "เบอร์โทร", true],
  ["addressLine1", "ที่อยู่", true],
  ["addressLine2", "ที่อยู่เพิ่มเติม", false],
  ["subdistrict", "แขวง / ตำบล", true],
  ["district", "เขต / อำเภอ", true],
  ["province", "จังหวัด", true],
  ["postalCode", "รหัสไปรษณีย์", true],
  ["countryCode", "ประเทศ (TH)", true],
  ["companyName", "บริษัท", false],
  ["taxId", "เลขประจำตัวผู้เสียภาษี", false],
  ["branchNumber", "รหัสสาขา", false],
  ["email", "อีเมล", false],
] as const;
export function OrderAddressFields({
  prefix,
  value,
}: {
  prefix: string;
  value?: OrderAddress;
}) {
  return (
    <div className="form-grid form-grid-two">
      {addressFields.map(([key, label, required]) => (
        <div className="form-field" key={key}>
          <label htmlFor={`${prefix}-${key}`}>
            {label}
            {required ? " *" : ""}
          </label>
          <input
            id={`${prefix}-${key}`}
            name={`${prefix}.${key}`}
            defaultValue={value?.[key] ?? (key === "countryCode" ? "TH" : "")}
            required={required}
            maxLength={key === "countryCode" ? 2 : 500}
            type={key === "email" ? "email" : "text"}
          />
        </div>
      ))}
    </div>
  );
}
export function addressFromForm(form: FormData, prefix: string) {
  return Object.fromEntries(
    addressFields.map(([key, , required]) => [
      key,
      String(form.get(`${prefix}.${key}`) ?? "").trim() ||
        (required ? "" : null),
    ]),
  );
}
