import { describe, expect, it } from "vitest";

import {
  activeCategoryLeafOptions,
  categoryParentChange,
  categoryListPath,
  createCategorySchema,
  filterCategoryParentOptions,
  flattenCategoryTree,
  flattenCategoryTreeForDisplay,
  parseCategoryTreeResponse,
  requiredParentLevel,
  updateCategorySchema,
} from "../../../src/modules/catalog/categories";
import type { CategoryTreeNode } from "../../../src/modules/catalog/types";

const categoryResponse = {
  data: [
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
  ],
};

describe("category tree contract", () => {
  it("parses the bilingual category response", () => {
    const categories = parseCategoryTreeResponse(categoryResponse);

    expect(categories[0]?.english?.name).toBe("Clothing");
    expect(categories[0]?.level).toBe("A");
    expect(categories[0]?.children[0]?.level).toBe("B");
    expect(categories[0]?.children[0]?.thai).toBeNull();
  });

  it("flattens the tree with a display depth", () => {
    const rows = flattenCategoryTree(
      parseCategoryTreeResponse(categoryResponse),
    );

    expect(rows.map(({ code, depth }) => ({ code, depth }))).toEqual([
      { code: "clothing", depth: 1 },
      { code: "outerwear", depth: 2 },
    ]);
  });

  it("builds branch prefixes that preserve sibling connections", () => {
    const response = structuredClone(categoryResponse);
    const firstRoot = response.data[0]!;
    const secondChild = structuredClone(firstRoot.children[0]!);
    secondChild.id = "30000000-0000-4000-8000-000000000003";
    secondChild.code = "dresses";
    firstRoot.children.push(secondChild);

    const secondRoot = structuredClone(firstRoot);
    secondRoot.id = "40000000-0000-4000-8000-000000000004";
    secondRoot.code = "shoes";
    secondRoot.children = [];
    response.data.push(secondRoot);

    const rows = flattenCategoryTreeForDisplay(
      parseCategoryTreeResponse(response),
    );

    expect(rows.map(({ code, treePrefix }) => ({ code, treePrefix }))).toEqual([
      { code: "clothing", treePrefix: "├── " },
      { code: "outerwear", treePrefix: "│   ├── " },
      { code: "dresses", treePrefix: "│   └── " },
      { code: "shoes", treePrefix: "└── " },
    ]);
  });

  it("rejects unsupported category statuses", () => {
    const invalid = structuredClone(categoryResponse);
    invalid.data[0]!.status = "deleted";

    expect(() => parseCategoryTreeResponse(invalid)).toThrow();
  });

  it("rejects a tree whose level does not match its parent", () => {
    const invalid = structuredClone(categoryResponse);
    invalid.data[0]!.children[0]!.level = "C";

    expect(() => parseCategoryTreeResponse(invalid)).toThrow();
  });
});

describe("create category contract", () => {
  const request = {
    parentId: null,
    level: "A",
    code: "  CLOTHING ",
    status: "active",
    thai: {
      name: " เสื้อผ้า ",
      slug: " เสื้อผ้า ",
      description: "",
      seoTitle: "",
      seoDescription: null,
    },
    english: {
      name: " Clothing ",
      slug: " CLOTHING ",
      description: "",
      seoTitle: "Clothing",
      seoDescription: "",
    },
  };

  it("normalizes a complete bilingual request", () => {
    const parsed = createCategorySchema.parse(request);

    expect(parsed.code).toBe("clothing");
    expect(parsed.level).toBe("A");
    expect(parsed.thai.name).toBe("เสื้อผ้า");
    expect(parsed.english.slug).toBe("clothing");
    expect(parsed.thai.seoTitle).toBeNull();
    expect(parsed.english.seoDescription).toBeNull();
  });

  it("rejects archived status and invalid code", () => {
    expect(
      createCategorySchema.safeParse({
        ...request,
        status: "archived",
      }).success,
    ).toBe(false);
    expect(
      createCategorySchema.safeParse({ ...request, code: "Clothing & More" })
        .success,
    ).toBe(false);
  });

  it("rejects the removed sortOrder field", () => {
    expect(
      createCategorySchema.safeParse({ ...request, sortOrder: 0 }).success,
    ).toBe(false);
  });

  it("requires both locales and rejects unknown request fields", () => {
    const withoutThai = { ...request } as Record<string, unknown>;
    delete withoutThai.thai;

    expect(createCategorySchema.safeParse(withoutThai).success).toBe(false);
    expect(
      createCategorySchema.safeParse({ ...request, unexpected: true }).success,
    ).toBe(false);
  });

  it("enforces the parent relationship for every level", () => {
    const parentId = "10000000-0000-4000-8000-000000000001";

    expect(
      createCategorySchema.safeParse({ ...request, level: "A", parentId })
        .success,
    ).toBe(false);
    expect(
      createCategorySchema.safeParse({ ...request, level: "B", parentId: null })
        .success,
    ).toBe(false);
    expect(
      createCategorySchema.safeParse({ ...request, level: "C", parentId })
        .success,
    ).toBe(true);
  });

  it("maps levels to the only parent level they may use", () => {
    expect(requiredParentLevel("A")).toBeNull();
    expect(requiredParentLevel("B")).toBe("A");
    expect(requiredParentLevel("C")).toBe("B");
  });
});

describe("update category contract", () => {
  const request = {
    parentId: null,
    status: "draft",
    thai: {
      name: " เสื้อคลุม ",
      slug: " เสื้อคลุม ",
      description: " รายละเอียด ",
      seoTitle: "",
      seoDescription: null,
    },
    english: {
      name: " Jackets ",
      slug: " JACKETS ",
      description: " Updated ",
      seoTitle: "Jackets",
      seoDescription: "",
    },
    expectedUpdatedAt: "2026-12-03T12:30:00Z",
  };

  it("normalizes a complete editable category payload", () => {
    const parsed = updateCategorySchema.parse(request);

    expect(parsed.english?.slug).toBe("jackets");
    expect(parsed.thai?.description).toBe("รายละเอียด");
    expect(parsed.thai?.seoTitle).toBeNull();
  });

  it("requires optimistic locking and never sends the stable code", () => {
    const withoutTimestamp = { ...request } as Record<string, unknown>;
    delete withoutTimestamp.expectedUpdatedAt;

    expect(updateCategorySchema.safeParse(withoutTimestamp).success).toBe(
      false,
    );
    expect(
      updateCategorySchema.safeParse({ ...request, code: "new-code" }).success,
    ).toBe(false);
    expect(
      updateCategorySchema.safeParse({ ...request, level: "C" }).success,
    ).toBe(false);
    expect(
      updateCategorySchema.safeParse({ ...request, sortOrder: 20 }).success,
    ).toBe(false);
  });

  it("accepts a partial update without parentId when the parent is unchanged", () => {
    expect(
      updateCategorySchema.parse({
        status: "active",
        expectedUpdatedAt: request.expectedUpdatedAt,
      }),
    ).toEqual({
      status: "active",
      expectedUpdatedAt: request.expectedUpdatedAt,
    });
  });

  it("rejects archived status and malformed timestamps", () => {
    expect(
      updateCategorySchema.safeParse({ ...request, status: "archived" })
        .success,
    ).toBe(false);
    expect(
      updateCategorySchema.safeParse({
        ...request,
        expectedUpdatedAt: "not-a-date",
      }).success,
    ).toBe(false);
  });
});

describe("category list redirect", () => {
  it("builds created and updated result URLs", () => {
    expect(categoryListPath("created", "category/id")).toBe(
      "/admin/categories?created=category%2Fid",
    );
    expect(categoryListPath("updated", "category/id")).toBe(
      "/admin/categories?updated=category%2Fid",
    );
  });
});

describe("category parent selection", () => {
  const options = [
    { id: "a", level: "A" as const },
    { id: "b", level: "B" as const },
    { id: "c", level: "C" as const },
  ];

  it("shows no parents for A, only A for B, and only B for C", () => {
    expect(filterCategoryParentOptions(options, "A")).toEqual([]);
    expect(filterCategoryParentOptions(options, "B")).toEqual([options[0]]);
    expect(filterCategoryParentOptions(options, "C")).toEqual([options[1]]);
  });

  it("omits parentId from PATCH when the parent is unchanged", () => {
    const parentId = "10000000-0000-4000-8000-000000000001";

    expect(categoryParentChange(parentId, parentId)).toEqual({});
    expect(categoryParentChange(null, parentId)).toEqual({ parentId: null });
  });
});

describe("product category options", () => {
  it("returns active leaf categories at any level with their full Thai path", () => {
    const response = structuredClone(categoryResponse) as unknown as {
      data: CategoryTreeNode[];
    };
    const clothing = response.data[0]!;
    const tops = clothing.children[0]!;
    tops.status = "active";
    tops.thai = {
      name: "เสื้อท่อนบน",
      slug: "เสื้อท่อนบน",
      description: "",
      seoTitle: null,
      seoDescription: null,
    };
    tops.children = [
      {
        ...structuredClone(tops),
        id: "30000000-0000-4000-8000-000000000003",
        parentId: tops.id,
        level: "C",
        code: "t-shirts",
        thai: {
          name: "เสื้อยืด",
          slug: "เสื้อยืด",
          description: "",
          seoTitle: null,
          seoDescription: null,
        },
        english: {
          name: "T-Shirts",
          slug: "t-shirts",
          description: "",
          seoTitle: null,
          seoDescription: null,
        },
        children: [],
      },
    ];
    clothing.children.push(
      {
        ...structuredClone(tops),
        id: "40000000-0000-4000-8000-000000000004",
        parentId: clothing.id,
        level: "B",
        code: "dresses",
        thai: {
          name: "เดรสและกระโปรง",
          slug: "เดรสและกระโปรง",
          description: "",
          seoTitle: null,
          seoDescription: null,
        },
        english: {
          name: "Dresses and Skirts",
          slug: "dresses-and-skirts",
          description: "",
          seoTitle: null,
          seoDescription: null,
        },
        children: [],
      },
      {
        ...structuredClone(tops),
        id: "50000000-0000-4000-8000-000000000005",
        parentId: clothing.id,
        level: "B",
        code: "hidden",
        status: "draft",
        children: [],
      },
    );

    expect(
      activeCategoryLeafOptions(parseCategoryTreeResponse(response)),
    ).toEqual([
      {
        id: "30000000-0000-4000-8000-000000000003",
        label: "เสื้อผ้า / เสื้อท่อนบน / เสื้อยืด",
      },
      {
        id: "40000000-0000-4000-8000-000000000004",
        label: "เสื้อผ้า / เดรสและกระโปรง",
      },
    ]);
  });
});
