import Link from "next/link";

export default function RootNotFound() {
  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <p className="eyebrow">404</p>
        <h1>ไม่พบหน้าที่ต้องการ</h1>
        <Link className="button button-primary" href="/admin">
          กลับหน้าหลังบ้าน
        </Link>
      </section>
    </main>
  );
}
