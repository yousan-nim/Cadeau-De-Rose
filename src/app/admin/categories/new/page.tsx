import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { CategoryForm } from "@/components/admin/category-form";
import { canManageCategories } from "@/lib/auth/authorize";
import { getCurrentStaff } from "@/lib/auth/staff-session";
import { flattenCategoryTree } from "@/modules/catalog/categories";
import { listAdminCategories } from "@/modules/catalog/service";

export default async function NewCategoryPage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  if (!canManageCategories(staff)) redirect("/admin/categories");

  const categories = await listAdminCategories();
  const parentOptions = flattenCategoryTree(categories)
    .filter(({ level, status }) => level !== "C" && status !== "archived")
    .map(({ id, level, thai, english, code }) => ({
      id,
      level,
      label: thai?.name ?? english?.name ?? code,
    }));

  return (
    <AdminShell staff={staff}>
      <main className="admin-page admin-page-form">
        <header className="admin-page-header">
          <div>
            <Link className="back-link" href="/admin/categories">
              ← รายการหมวดหมู่
            </Link>
            <h1>เพิ่มหมวดหมู่</h1>
            <p>Create a bilingual category or subcategory.</p>
          </div>
        </header>
        <CategoryForm parentOptions={parentOptions} />
      </main>
    </AdminShell>
  );
}
