"use client";

export default function StorefrontError({
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  return (
    <main className="empty-state">
      <p className="eyebrow">Storefront error</p>
      <h1>เกิดข้อผิดพลาด</h1>
      <button className="button button-primary" onClick={reset}>
        ลองอีกครั้ง
      </button>
    </main>
  );
}
