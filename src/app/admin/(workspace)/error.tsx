"use client";

export default function AdminError({
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  return (
    <main className="admin-page">
      <section className="empty-state align-left">
        <p className="eyebrow">Back office error</p>
        <h1>เปิดข้อมูลไม่ได้</h1>
        <p>โหลดข้อมูลไม่สำเร็จ กรุณาลองอีกครั้ง</p>
        <button className="button button-primary" onClick={reset}>
          ลองอีกครั้ง
        </button>
      </section>
    </main>
  );
}
