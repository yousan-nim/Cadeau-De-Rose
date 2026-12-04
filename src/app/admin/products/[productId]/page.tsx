import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ProductDetailContent } from "@/components/admin/product-detail-content";

import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentStaff } from "@/lib/auth/staff-session";

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");

  const { productId } = await params;

  return (
    <AdminShell staff={staff}>
      <main className="admin-page">
        <Link className="back-link" href="/admin/products">
          ← รายการสินค้า
        </Link>
        {z.uuid().safeParse(productId).success ? (
          <ProductDetailContent productId={productId} />
        ) : (
          <section className="empty-state align-left" role="alert">
            <h1>รายละเอียดสินค้า</h1>
            <p>ไม่พบสินค้า</p>
            <Link
              className="button button-secondary"
              href={`/admin/products/${encodeURIComponent(productId)}`}
            >
              ลองใหม่
            </Link>
          </section>
        )}
      </main>
    </AdminShell>
  );
}
