import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CategoryTreeTable } from "../../../src/components/admin/category-tree-table";
import type { CategoryTreeNode } from "../../../src/modules/catalog/types";

const categories: CategoryTreeNode[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    parentId: null,
    level: "A",
    code: "clothing",
    status: "active",
    thai: {
      name: "เสื้อผ้า",
      slug: "เสื้อผ้า",
      description: "",
      seoTitle: null,
      seoDescription: null,
    },
    english: {
      name: "Clothing",
      slug: "clothing",
      description: "",
      seoTitle: null,
      seoDescription: null,
    },
    createdAt: "2026-12-03T12:00:00Z",
    updatedAt: "2026-12-03T12:00:00Z",
    children: [
      {
        id: "20000000-0000-4000-8000-000000000002",
        parentId: "10000000-0000-4000-8000-000000000001",
        level: "B",
        code: "outerwear",
        status: "draft",
        thai: null,
        english: {
          name: "Outerwear",
          slug: "outerwear",
          description: "",
          seoTitle: null,
          seoDescription: null,
        },
        createdAt: "2026-12-03T12:00:00Z",
        updatedAt: "2026-12-03T12:30:00Z",
        children: [],
      },
    ],
  },
];

describe("CategoryTreeTable", () => {
  it("renders bilingual names and hierarchy levels", () => {
    const html = renderToStaticMarkup(
      <CategoryTreeTable categories={categories} canManage={false} />,
    );

    expect(html).toContain("เสื้อผ้า");
    expect(html).toContain("Clothing");
    expect(html).toContain("Outerwear");
    expect(html).toContain("ระดับ A");
    expect(html).toContain("ระดับ B");
    expect(html).toContain("category-tree-prefix");
    expect(html).toContain("└──");
    expect(html).not.toContain("<th>ลำดับ</th>");
  });

  it("shows edit links only to staff who can manage categories", () => {
    const managerHtml = renderToStaticMarkup(
      <CategoryTreeTable categories={categories} canManage />,
    );
    const viewerHtml = renderToStaticMarkup(
      <CategoryTreeTable categories={categories} canManage={false} />,
    );

    expect(managerHtml).toContain(
      "/admin/categories/10000000-0000-4000-8000-000000000001/edit",
    );
    expect(managerHtml).toContain("แก้ไข");
    expect(managerHtml).toContain("button-compact");
    expect(viewerHtml).not.toContain("แก้ไข");
  });
});
