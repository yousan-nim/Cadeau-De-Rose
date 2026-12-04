import Link from "next/link";

import { flattenCategoryTreeForDisplay } from "@/modules/catalog/categories";
import type { CategoryStatus, CategoryTreeNode } from "@/modules/catalog/types";

const statusLabels: Record<CategoryStatus, string> = {
  active: "เผยแพร่",
  draft: "ฉบับร่าง",
  archived: "เก็บถาวร",
};

export function CategoryTreeTable({
  categories,
  canManage,
}: Readonly<{ categories: CategoryTreeNode[]; canManage: boolean }>) {
  const rows = flattenCategoryTreeForDisplay(categories);

  return (
    <div className="table-frame">
      <table className="category-table">
        <caption className="sr-only">โครงสร้างหมวดหมู่สินค้า</caption>
        <thead>
          <tr>
            <th>Category / หมวดหมู่</th>
            <th>รหัส</th>
            <th>ลำดับชั้น</th>
            <th>สถานะ</th>
            {canManage ? <th aria-label="การทำงาน" /> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((category) => {
            const primaryName =
              category.thai?.name ?? category.english?.name ?? category.code;
            const secondaryName = category.english?.name;

            return (
              <tr key={category.id}>
                <td>
                  <div className="category-name">
                    <span className="category-tree-prefix" aria-hidden="true">
                      {category.treePrefix}
                    </span>
                    <span className="category-name-label">
                      <strong>{primaryName}</strong>
                      {secondaryName && secondaryName !== primaryName ? (
                        <small>{secondaryName}</small>
                      ) : null}
                    </span>
                  </div>
                </td>
                <td>
                  <code>{category.code}</code>
                </td>
                <td>ระดับ {category.level}</td>
                <td>
                  <span className={`status status-${category.status}`}>
                    {statusLabels[category.status]}
                  </span>
                </td>
                {canManage ? (
                  <td>
                    {category.status === "archived" ? (
                      <span aria-label="หมวดหมู่ที่เก็บถาวรแก้ไขไม่ได้">—</span>
                    ) : (
                      <Link
                        className="button button-secondary button-compact"
                        href={`/admin/categories/${encodeURIComponent(category.id)}/edit`}
                      >
                        แก้ไข
                      </Link>
                    )}
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
