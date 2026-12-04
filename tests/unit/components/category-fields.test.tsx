import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CategoryBasicFields } from "../../../src/components/admin/category-fields";
import type { Category } from "../../../src/modules/catalog/types";

const parentOptions = [
  { id: "parent-a", label: "เสื้อผ้า", level: "A" as const },
  { id: "parent-b", label: "เสื้อท่อนบน", level: "B" as const },
];

const category: Category = {
  id: "20000000-0000-4000-8000-000000000002",
  parentId: "10000000-0000-4000-8000-000000000001",
  level: "B",
  code: "tops",
  status: "active",
  thai: null,
  english: null,
  createdAt: "2026-12-03T12:00:00Z",
  updatedAt: "2026-12-03T12:00:00Z",
};

describe("CategoryBasicFields", () => {
  it("shows level selection and hides parent selection for a new level A", () => {
    const html = renderToStaticMarkup(
      <CategoryBasicFields
        parentOptions={parentOptions}
        level="A"
        parentId=""
        onLevelChange={() => undefined}
        onParentIdChange={() => undefined}
      />,
    );

    expect(html).toContain('name="level"');
    expect(html).not.toContain('name="parentId"');
    expect(html).not.toContain('name="sortOrder"');
  });

  it("shows only level A parents when creating level B", () => {
    const html = renderToStaticMarkup(
      <CategoryBasicFields
        parentOptions={parentOptions}
        level="B"
        parentId=""
        onLevelChange={() => undefined}
        onParentIdChange={() => undefined}
      />,
    );

    expect(html).toContain('value="parent-a"');
    expect(html).not.toContain('value="parent-b"');
  });

  it("does not render an editable level field while editing", () => {
    const html = renderToStaticMarkup(
      <CategoryBasicFields
        category={category}
        parentOptions={parentOptions}
        level="B"
        parentId={category.parentId ?? ""}
        onLevelChange={() => undefined}
        onParentIdChange={() => undefined}
      />,
    );

    expect(html).not.toContain('name="level"');
    expect(html).toContain('name="parentId"');
    expect(html).not.toContain('name="sortOrder"');
  });
});
