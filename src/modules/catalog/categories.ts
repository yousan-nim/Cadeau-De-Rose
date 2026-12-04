import { z } from "zod";

import {
  categoryLevels,
  categoryStatuses,
  type CategoryLevel,
  type CategoryTreeDisplayRow,
  type CategoryTreeNode,
  type CategoryTreeRow,
} from "./types";

const categoryTranslationSchema = z.object({
  name: z.string(),
  slug: z.string(),
  description: z.string(),
  seoTitle: z.string().nullable(),
  seoDescription: z.string().nullable(),
});

const normalizedRequiredText = z.string().trim().min(1).max(160);

function normalizedSeoText(maximum: number) {
  return z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? null : value,
    z.string().trim().min(1).max(maximum).nullable(),
  );
}

const createCategoryTranslationSchema = z
  .object({
    name: normalizedRequiredText,
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(1)
      .max(180)
      .regex(
        /^[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:-[\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*$/u,
      ),
    description: z.string().trim().max(10_000),
    seoTitle: normalizedSeoText(200),
    seoDescription: normalizedSeoText(500),
  })
  .strict();

export const createCategorySchema = z
  .object({
    parentId: z.uuid().nullable(),
    level: z.enum(categoryLevels),
    code: z
      .string()
      .trim()
      .toLowerCase()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9_-]+$/),
    status: z.enum(["draft", "active"]),
    thai: createCategoryTranslationSchema,
    english: createCategoryTranslationSchema,
  })
  .strict()
  .superRefine(({ level, parentId }, context) => {
    if (level === "A" && parentId !== null) {
      context.addIssue({
        code: "custom",
        path: ["parentId"],
        message: "Level A categories cannot have a parent",
      });
    }
    if (level !== "A" && parentId === null) {
      context.addIssue({
        code: "custom",
        path: ["parentId"],
        message: `Level ${level} categories require a parent`,
      });
    }
  });

export type CreateCategoryRequest = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = z
  .object({
    parentId: z.uuid().nullable().optional(),
    status: z.enum(["draft", "active"]).optional(),
    thai: createCategoryTranslationSchema.optional(),
    english: createCategoryTranslationSchema.optional(),
    expectedUpdatedAt: z.iso.datetime({ offset: true }),
  })
  .strict()
  .refine(
    (value) =>
      value.parentId !== undefined ||
      value.status !== undefined ||
      value.thai !== undefined ||
      value.english !== undefined,
    { message: "Provide at least one category field to update" },
  );

export type UpdateCategoryRequest = z.infer<typeof updateCategorySchema>;

const categorySchema = z.object({
  id: z.uuid(),
  parentId: z.uuid().nullable(),
  level: z.enum(categoryLevels),
  code: z.string(),
  status: z.enum(categoryStatuses),
  thai: categoryTranslationSchema.nullable(),
  english: categoryTranslationSchema.nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});

const categoryTreeNodeSchema: z.ZodType<CategoryTreeNode> = z.lazy(() =>
  categorySchema.extend({ children: z.array(categoryTreeNodeSchema) }),
);

const categoryTreeResponseSchema = z.object({
  data: z.array(categoryTreeNodeSchema),
});

const categoryResponseSchema = z.object({ data: categorySchema });

export function requiredParentLevel(
  level: CategoryLevel,
): CategoryLevel | null {
  if (level === "A") return null;
  return level === "B" ? "A" : "B";
}

export function filterCategoryParentOptions<T extends { level: CategoryLevel }>(
  options: readonly T[],
  level: CategoryLevel,
): T[] {
  const parentLevel = requiredParentLevel(level);
  return parentLevel
    ? options.filter((option) => option.level === parentLevel)
    : [];
}

export function categoryParentChange(
  parentId: string | null,
  originalParentId: string | null,
): { parentId?: string | null } {
  return parentId === originalParentId ? {} : { parentId };
}

function assertValidHierarchy(
  nodes: CategoryTreeNode[],
  parentLevel: CategoryLevel | null = null,
  parentId: string | null = null,
) {
  nodes.forEach((node) => {
    if (
      requiredParentLevel(node.level) !== parentLevel ||
      node.parentId !== parentId
    ) {
      throw new Error("Category level does not match its parent");
    }
    if (node.level === "C" && node.children.length) {
      throw new Error("Level C categories cannot have children");
    }
    assertValidHierarchy(node.children, node.level, node.id);
  });
}

export function parseCategoryTreeResponse(value: unknown) {
  const { data } = categoryTreeResponseSchema.parse(value);
  assertValidHierarchy(data);
  return data;
}

export function parseCategoryResponse(value: unknown) {
  return categoryResponseSchema.parse(value).data;
}

export function flattenCategoryTree(
  nodes: CategoryTreeNode[],
  depth = 1,
): CategoryTreeRow[] {
  return nodes.flatMap((node) => [
    { ...node, depth },
    ...flattenCategoryTree(node.children, depth + 1),
  ]);
}

export function flattenCategoryTreeForDisplay(
  nodes: CategoryTreeNode[],
  ancestorContinues: boolean[] = [],
): CategoryTreeDisplayRow[] {
  return nodes.flatMap((node, index) => {
    const hasNextSibling = index < nodes.length - 1;
    const ancestorPrefix = ancestorContinues
      .map((continues) => (continues ? "│   " : "    "))
      .join("");
    const treePrefix = `${ancestorPrefix}${hasNextSibling ? "├── " : "└── "}`;
    const depth = ancestorContinues.length + 1;

    return [
      { ...node, depth, treePrefix },
      ...flattenCategoryTreeForDisplay(node.children, [
        ...ancestorContinues,
        hasNextSibling,
      ]),
    ];
  });
}

export function activeCategoryLeafOptions(
  nodes: CategoryTreeNode[],
  ancestorNames: string[] = [],
): { id: string; label: string }[] {
  return nodes.flatMap((node) => {
    const name = node.thai?.name ?? node.english?.name ?? node.code;
    const fullPath = [...ancestorNames, name];

    if (node.children.length === 0) {
      return node.status === "active"
        ? [{ id: node.id, label: fullPath.join(" / ") }]
        : [];
    }

    return activeCategoryLeafOptions(node.children, fullPath);
  });
}

export function categoryListPath(
  result: "created" | "updated",
  categoryId: string,
) {
  return `/admin/categories?${result}=${encodeURIComponent(categoryId)}`;
}
