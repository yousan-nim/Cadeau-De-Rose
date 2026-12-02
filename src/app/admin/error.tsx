"use client";

export default function AdminError({
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <p className="eyebrow">Back office error</p>
        <h1>เปิดข้อมูลไม่ได้</h1>
        <p>กรุณาลองใหม่ หากยังพบปัญหาให้ตรวจสอบการเชื่อมต่อ Supabase</p>
        <button className="button button-primary" onClick={reset}>
          ลองอีกครั้ง
        </button>
      </section>
    </main>
  );
}
