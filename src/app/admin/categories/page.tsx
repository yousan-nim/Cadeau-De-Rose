import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { CategoryTreeTable } from "@/components/admin/category-tree-table";
import { canManageCategories } from "@/lib/auth/authorize";
import { getCurrentStaff } from "@/lib/auth/staff-session";
import { flattenCategoryTree } from "@/modules/catalog/categories";
import { listAdminCategories } from "@/modules/catalog/service";

export default async function AdminCategoriesPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ created?: string; updated?: string }>;
}>) {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");

  const [{ created, updated }, categories] = await Promise.all([
    searchParams,
    listAdminCategories(),
  ]);
  const canCreate = canManageCategories(staff);
  const rows = flattenCategoryTree(categories);
  const activeCount = rows.filter(({ status }) => status === "active").length;
  const draftCount = rows.filter(({ status }) => status === "draft").length;
  const archivedCount = rows.filter(
    ({ status }) => status === "archived",
  ).length;

  return (
    <AdminShell staff={staff}>
      <main className="admin-page">
        <header className="admin-page-header">
          <div>
            <p className="eyebrow">Catalog structure</p>
            <h1>หมวดหมู่</h1>
            <p>ดูโครงสร้าง Category และ Subcategory ได้สูงสุด 3 ระดับ</p>
          </div>
          {canCreate ? (
            <Link
              className="button button-primary"
              href="/admin/categories/new"
            >
              เพิ่มหมวดหมู่
            </Link>
          ) : null}
        </header>

        {created || updated ? (
          <div className="alert alert-success" role="status">
            <strong>{updated ? "บันทึกการแก้ไขแล้ว" : "บันทึกหมวดหมู่แล้ว"}</strong>
            <span>
              {updated
                ? "ข้อมูลหมวดหมู่ถูกอัปเดตเรียบร้อย"
                : "หมวดหมู่ใหม่ถูกเพิ่มเข้าสู่ catalog เรียบร้อย"}
            </span>
          </div>
        ) : null}

        {rows.length ? (
          <>
            <section className="category-summary" aria-label="สรุปหมวดหมู่">
              <div>
                <span>ทั้งหมด</span>
                <strong>{rows.length}</strong>
              </div>
              <div>
                <span>เผยแพร่</span>
                <strong>{activeCount}</strong>
              </div>
              <div>
                <span>ฉบับร่าง</span>
                <strong>{draftCount}</strong>
              </div>
              <div>
                <span>เก็บถาวร</span>
                <strong>{archivedCount}</strong>
              </div>
            </section>
            <CategoryTreeTable categories={categories} canManage={canCreate} />
          </>
        ) : (
          <section className="empty-state">
            <p className="eyebrow">No categories yet</p>
            <h2>ยังไม่มีหมวดหมู่สินค้า</h2>
            <p>เพิ่มหมวดหมู่แรกพร้อมข้อมูลภาษาไทยและอังกฤษ</p>
            {canCreate ? (
              <Link
                className="button button-primary"
                href="/admin/categories/new"
              >
                เพิ่มหมวดหมู่แรก
              </Link>
            ) : null}
          </section>
        )}
      </main>
    </AdminShell>
  );
}
