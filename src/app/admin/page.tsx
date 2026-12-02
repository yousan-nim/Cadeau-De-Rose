import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentStaff } from "@/lib/auth/staff-session";

export default async function AdminDashboardPage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");

  return (
    <AdminShell staff={staff}>
      <main className="admin-page">
        <header className="admin-page-header">
          <div>
            <p className="eyebrow">Dashboard</p>
            <h1>สวัสดี {staff.displayName}</h1>
            <p>เริ่มต้นจัดการ catalog ของ Cadeau De Rose</p>
          </div>
          <Link className="button button-primary" href="/admin/products/new">
            เพิ่มสินค้า
          </Link>
        </header>

        <section className="admin-intro-panel">
          <p className="section-number">01</p>
          <div>
            <h2>Catalog foundation</h2>
            <p>
              ระบบส่วนแรกพร้อมสำหรับสร้างสินค้าแบบสองภาษา พร้อม SKU และราคาขายเริ่มต้น
            </p>
            <Link className="text-link" href="/admin/products">
              ไปที่รายการสินค้า →
            </Link>
          </div>
        </section>
      </main>
    </AdminShell>
  );
}
