import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentStaff } from "@/lib/auth/staff-session";

export default async function AdminProductDetailPage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");

  return (
    <AdminShell staff={staff}>
      <main className="admin-page">
        <Link className="back-link" href="/admin/products">
          ← รายการสินค้า
        </Link>
        <section className="empty-state align-left">
          <p className="eyebrow">Next increment</p>
          <h1>แก้ไขสินค้า</h1>
          <p>รอบนี้รองรับการเพิ่มและดูรายการสินค้า ส่วนแก้ไขจะทำเป็นลำดับถัดไป</p>
        </section>
      </main>
    </AdminShell>
  );
}
