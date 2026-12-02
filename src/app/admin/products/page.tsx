import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { canManageProducts } from "@/lib/auth/authorize";
import { getCurrentStaff } from "@/lib/auth/staff-session";
import { listAdminProducts } from "@/modules/catalog/service";

const money = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 0,
});

export default async function AdminProductsPage({
  searchParams,
}: Readonly<{ searchParams: Promise<{ created?: string }> }>) {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");

  const [{ created }, products] = await Promise.all([
    searchParams,
    listAdminProducts(),
  ]);
  const canCreate = canManageProducts(staff);

  return (
    <AdminShell staff={staff}>
      <main className="admin-page">
        <header className="admin-page-header">
          <div>
            <p className="eyebrow">Catalog</p>
            <h1>สินค้า</h1>
            <p>จัดการข้อมูลสินค้า คำแปล SKU และราคาขาย</p>
          </div>
          {canCreate ? (
            <Link className="button button-primary" href="/admin/products/new">
              เพิ่มสินค้า
            </Link>
          ) : null}
        </header>

        {created ? (
          <div className="alert alert-success" role="status">
            <strong>บันทึกสินค้าแล้ว</strong>
            <span>สินค้าใหม่ถูกเพิ่มเข้าสู่ catalog เรียบร้อย</span>
          </div>
        ) : null}

        {products.length ? (
          <div className="table-frame">
            <table>
              <thead>
                <tr>
                  <th>สินค้า</th>
                  <th>SKU</th>
                  <th>ราคา</th>
                  <th>สถานะ</th>
                  <th aria-label="การทำงาน" />
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <strong>{product.internalName}</strong>
                      <small>{product.productCode}</small>
                    </td>
                    <td>{product.sku}</td>
                    <td>{money.format(product.priceAmount / 100)}</td>
                    <td>
                      <span className={`status status-${product.status}`}>
                        {product.status === "active" ? "เผยแพร่" : "ฉบับร่าง"}
                      </span>
                    </td>
                    <td>
                      <Link className="text-link" href={`/admin/products/${product.id}`}>
                        ดู
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <section className="empty-state">
            <p className="eyebrow">No products yet</p>
            <h2>ยังไม่มีสินค้าใน catalog</h2>
            <p>เพิ่มสินค้าชิ้นแรกพร้อมข้อมูลภาษาไทยและอังกฤษ</p>
            {canCreate ? (
              <Link className="button button-primary" href="/admin/products/new">
                เพิ่มสินค้าชิ้นแรก
              </Link>
            ) : null}
          </section>
        )}
      </main>
    </AdminShell>
  );
}
