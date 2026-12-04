"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInvalidateAdminData } from "./admin-query-provider";

import {
  CategoryBasicFields,
  type CategoryParentOption,
  LocalizedCategoryFields,
} from "@/components/admin/category-fields";
import { adminApiRoutes, adminCategoryRoute } from "@/lib/http/routes";
import {
  categoryParentChange,
  categoryListPath,
  createCategorySchema,
  parseCategoryResponse,
  updateCategorySchema,
} from "@/modules/catalog/categories";
import type { Category, CategoryLevel } from "@/modules/catalog/types";

function formValue(form: FormData, field: string) {
  return String(form.get(field) ?? "");
}

function localizedFields(form: FormData, locale: "thai" | "english") {
  return {
    name: formValue(form, `${locale}Name`),
    slug: formValue(form, `${locale}Slug`),
    description: formValue(form, `${locale}Description`),
    seoTitle: formValue(form, `${locale}SeoTitle`),
    seoDescription: formValue(form, `${locale}SeoDescription`),
  };
}

function apiProblemDetail(value: unknown) {
  if (
    typeof value === "object" &&
    value !== null &&
    "detail" in value &&
    typeof value.detail === "string"
  ) {
    return value.detail;
  }
  return "ไม่สามารถบันทึกหมวดหมู่ได้";
}

export function CategoryForm({
  parentOptions,
  category,
}: Readonly<{
  parentOptions: CategoryParentOption[];
  category?: Category;
}>) {
  const router = useRouter();
  const invalidate = useInvalidateAdminData();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [level, setLevel] = useState<CategoryLevel>(category?.level ?? "A");
  const [parentId, setParentId] = useState(category?.parentId ?? "");

  function handleLevelChange(nextLevel: CategoryLevel) {
    setLevel(nextLevel);
    setParentId("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const form = new FormData(event.currentTarget);
    const editableFields = {
      status: formValue(form, "status"),
      thai: localizedFields(form, "thai"),
      english: localizedFields(form, "english"),
    };
    const normalizedParentId = level === "A" ? null : parentId || null;
    const result = category
      ? updateCategorySchema.safeParse({
          ...editableFields,
          ...categoryParentChange(normalizedParentId, category.parentId),
          expectedUpdatedAt: category.updatedAt,
        })
      : createCategorySchema.safeParse({
          ...editableFields,
          parentId: normalizedParentId,
          level,
          code: formValue(form, "code"),
        });

    if (!result.success) {
      setError(
        category
          ? "กรุณาตรวจสอบข้อมูลที่จำเป็นและรูปแบบ Slug"
          : "กรุณาตรวจสอบ Level, หมวดแม่, รูปแบบรหัส และ Slug",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(
        category ? adminCategoryRoute(category.id) : adminApiRoutes.categories,
        {
          method: category ? "PATCH" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(result.data),
        },
      );
      const body: unknown = await response.json();

      if (!response.ok) {
        setError(apiProblemDetail(body));
        return;
      }

      const savedCategory = parseCategoryResponse(body);
      await invalidate(["categories"]);
      router.replace(
        categoryListPath(category ? "updated" : "created", savedCategory.id),
      );
    } catch {
      setError("ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองอีกครั้ง");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="category-form" onSubmit={handleSubmit}>
      {error ? (
        <div className="alert alert-error" role="alert">
          <strong>ยังบันทึกหมวดหมู่ไม่ได้</strong>
          <span>{error}</span>
        </div>
      ) : null}

      <CategoryBasicFields
        category={category}
        parentOptions={parentOptions}
        level={level}
        parentId={parentId}
        onLevelChange={handleLevelChange}
        onParentIdChange={setParentId}
      />
      <LocalizedCategoryFields
        locale="thai"
        language="ไทย"
        number="02"
        initialValue={category?.thai}
      />
      <LocalizedCategoryFields
        locale="english"
        language="English"
        number="03"
        initialValue={category?.english}
      />

      <div className="form-actions">
        <Link className="button button-secondary" href="/admin/categories">
          ยกเลิก
        </Link>
        <button
          className="button button-primary"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "กำลังบันทึก…" : category ? "บันทึกการแก้ไข" : "บันทึกหมวดหมู่"}
        </button>
      </div>
    </form>
  );
}
