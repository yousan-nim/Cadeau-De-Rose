import type { Metadata } from "next";

import { StaffLoginForm } from "@/components/admin/staff-login-form";

export const metadata: Metadata = {
  title: "Admin Login — Cadeau De Rose",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="login-heading">
        <p className="eyebrow">Cadeau De Rose</p>
        <h1 id="login-heading">Back Office</h1>
        <p className="admin-login-intro">
          สำหรับเจ้าของและผู้ดูแลร้าน กรุณาเข้าสู่ระบบเพื่อจัดการสินค้า
        </p>
        <StaffLoginForm />
      </section>
    </main>
  );
}
