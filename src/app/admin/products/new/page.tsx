import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { ProductForm } from "@/components/admin/product-form";
import { canManageProducts } from "@/lib/auth/authorize";
import { getCurrentStaff } from "@/lib/auth/staff-session";
import { activeCategoryLeafOptions } from "@/modules/catalog/categories";
import { listAdminCategories } from "@/modules/catalog/service";

export default async function NewProductPage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  if (!canManageProducts(staff)) redirect("/admin/products");

  const categories = await listAdminCategories();
  const categoryOptions = activeCategoryLeafOptions(categories);

  return (
    <AdminShell staff={staff}>
      <main className="admin-page admin-page-form">
        <header className="admin-page-header">
          <div>
            <Link className="back-link" href="/admin/products">
              ← รายการสินค้า
            </Link>
            <h1>เพิ่มสินค้า</h1>
            <p>Create a bilingual product and its first sellable SKU.</p>
          </div>
        </header>
        <ProductForm categoryOptions={categoryOptions} />
      </main>
    </AdminShell>
  );
}
