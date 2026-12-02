import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentStaff } from "@/lib/auth/staff-session";

import { AdminShell } from "./admin-shell";

export async function AdminPendingPage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");

  return (
    <AdminShell staff={staff}>
      <main className="admin-page">
        <section className="empty-state align-left">
          <p className="eyebrow">Planned module</p>
          <h1>ส่วนนี้กำลังพัฒนา</h1>
          <p>รอบปัจจุบันเปิดใช้งานเฉพาะระบบล็อกอินและการเพิ่มสินค้า</p>
          <Link className="button button-primary" href="/admin/products">
            ไปที่สินค้า
          </Link>
        </section>
      </main>
    </AdminShell>
  );
}
