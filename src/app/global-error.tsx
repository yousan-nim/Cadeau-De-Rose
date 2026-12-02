"use client";

export default function GlobalError({
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  return (
    <html lang="th">
      <body>
        <main className="admin-login-page">
          <section className="admin-login-card">
            <p className="eyebrow">Unexpected error</p>
            <h1>เกิดข้อผิดพลาด</h1>
            <p>ระบบไม่สามารถเปิดหน้านี้ได้ กรุณาลองอีกครั้ง</p>
            <button className="button button-primary" onClick={reset}>
              ลองอีกครั้ง
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
