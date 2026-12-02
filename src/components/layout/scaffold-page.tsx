import Link from "next/link";

export function ScaffoldPage() {
  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <p className="eyebrow">Cadeau De Rose</p>
        <h1>Coming soon</h1>
        <p>ส่วนนี้อยู่ในโครงระบบและจะพัฒนาหลังจาก Admin Catalog พร้อมใช้งาน</p>
        <Link className="button button-primary" href="/admin">
          ไปที่ Back Office
        </Link>
      </section>
    </main>
  );
}
