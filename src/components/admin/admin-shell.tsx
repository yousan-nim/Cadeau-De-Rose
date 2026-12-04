import Link from "next/link";
import { AdminQueryScope } from "./admin-query-provider";
import { StaffSignoutButton } from "./staff-signout-button";

import type { StaffProfile } from "@/modules/staff/types";

const navigation = [
  { href: "/admin", label: "ภาพรวม", labelEn: "Overview" },
  { href: "/admin/products", label: "สินค้า", labelEn: "Products" },
  { href: "/admin/categories", label: "หมวดหมู่", labelEn: "Categories" },
  { href: "/admin/inventory", label: "คลังสินค้า", labelEn: "Inventory" },
  { href: "/admin/orders", label: "คำสั่งซื้อ", labelEn: "Orders" },
];

export function AdminShell({
  staff,
  children,
}: Readonly<{ staff: StaffProfile; children: React.ReactNode }>) {
  return (
    <AdminQueryScope scope={`${staff.userId}:${staff.role}`}>
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <Link className="admin-brand" href="/admin">
            <span>Cadeau De Rose</span>
            <small>Back Office</small>
          </Link>

          <nav aria-label="เมนูหลังบ้าน">
            <ul className="admin-nav-list">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>
                    <span>{item.label}</span>
                    <small>{item.labelEn}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="admin-sidebar-footer">
            <p>{staff.displayName}</p>
            <small>{staff.role}</small>
            <StaffSignoutButton />
          </div>
        </aside>

        <div className="admin-workspace">{children}</div>
      </div>
    </AdminQueryScope>
  );
}
