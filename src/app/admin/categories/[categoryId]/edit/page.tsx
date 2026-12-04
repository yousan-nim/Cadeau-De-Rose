import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { AdminShell } from "@/components/admin/admin-shell";
import { CategoryForm } from "@/components/admin/category-form";
import { canManageCategories } from "@/lib/auth/authorize";
import { getCurrentStaff } from "@/lib/auth/staff-session";
import { flattenCategoryTree } from "@/modules/catalog/categories";
import { CatalogRepositoryError } from "@/modules/catalog/repository";
import {
  getAdminCategory,
  listAdminCategories,
} from "@/modules/catalog/service";

export default async function EditCategoryPage({
  params,
}: PageProps<"/admin/categories/[categoryId]/edit">) {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  if (!canManageCategories(staff)) redirect("/admin/categories");

  const { categoryId } = await params;
  if (!z.uuid().safeParse(categoryId).success) notFound();

  let category;
  let categories;
  try {
    [category, categories] = await Promise.all([
      getAdminCategory(categoryId),
      listAdminCategories(),
    ]);
  } catch (error) {
    if (
      error instanceof CatalogRepositoryError &&
      error.databaseCode === "404"
    ) {
      notFound();
    }
    throw error;
  }

  if (category.status === "archived") redirect("/admin/categories");

  const categoryNode = flattenCategoryTree(categories).find(
    ({ id }) => id === category.id,
  );
  const excludedIds = new Set(
    categoryNode
      ? flattenCategoryTree([categoryNode]).map(({ id }) => id)
      : [category.id],
  );
  const parentOptions = flattenCategoryTree(categories)
    .filter(
      ({ id, level, status }) =>
        level !== "C" && status !== "archived" && !excludedIds.has(id),
    )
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
            <h1>แก้ไขหมวดหมู่</h1>
            <p>Update category content, hierarchy and publishing status.</p>
          </div>
        </header>
        <CategoryForm
          key={category.updatedAt}
          category={category}
          parentOptions={parentOptions}
        />
      </main>
    </AdminShell>
  );
}
