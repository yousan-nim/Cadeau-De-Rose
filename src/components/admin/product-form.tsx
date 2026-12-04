"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInvalidateAdminData } from "./admin-query-provider";
import { z } from "zod";

import {
  ProductMediaPicker,
  type ProductMediaDraft,
} from "@/components/admin/product-media-picker";
import {
  LocalizedProductFields,
  ProductBasicFields,
  type ProductCategoryOption,
} from "@/components/admin/product-fields";
import { adminApiRoutes } from "@/lib/http/routes";
import {
  createProductFieldsSchema,
  createProductSchema,
} from "@/modules/catalog/schemas";
import {
  ProductMediaUploadError,
  removeUploadedProductMedia,
  uploadProductMedia,
} from "@/modules/catalog/media-upload";

const productCreatedResponseSchema = z.object({
  data: z.object({ productId: z.uuid() }),
});

const productErrorResponseSchema = z.object({
  detail: z.string().optional(),
  error: z.object({ message: z.string().optional() }).optional(),
  errors: z
    .array(
      z.object({
        pointer: z.string().optional(),
        message: z.string(),
      }),
    )
    .optional(),
});

function formValue(form: FormData, field: string) {
  return String(form.get(field) ?? "");
}

class ProductSubmissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductSubmissionError";
  }
}

class ProductConnectionError extends Error {
  constructor() {
    super("การเชื่อมต่อขาดหายหลังอัปโหลดรูป กรุณาตรวจสอบรายการสินค้าก่อนลองอีกครั้ง");
    this.name = "ProductConnectionError";
  }
}

export function ProductForm({
  categoryOptions,
}: Readonly<{ categoryOptions: ProductCategoryOption[] }>) {
  const router = useRouter();
  const invalidate = useInvalidateAdminData();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [media, setMedia] = useState<ProductMediaDraft[]>([]);
  const [uploadProgress, setUploadProgress] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError("");
    setUploadProgress("");
    setIsSubmitting(true);
    const form = new FormData(event.currentTarget);
    const productId = crypto.randomUUID();
    let uploadedPaths: string[] = [];

    const productFields = {
      productId,
      categoryId: formValue(form, "categoryId"),
      productCode: formValue(form, "productCode"),
      internalName: formValue(form, "internalName"),
      productType: formValue(form, "productType"),
      status: formValue(form, "status"),
      sku: formValue(form, "sku"),
      priceBaht: formValue(form, "priceBaht"),
      thai: {
        name: formValue(form, "thaiName"),
        slug: formValue(form, "thaiSlug"),
        shortDescription: formValue(form, "thaiShortDescription"),
        description: formValue(form, "thaiDescription"),
      },
      english: {
        name: formValue(form, "englishName"),
        slug: formValue(form, "englishSlug"),
        shortDescription: formValue(form, "englishShortDescription"),
        description: formValue(form, "englishDescription"),
      },
    };

    if (!productFields.categoryId) {
      setError("กรุณาเลือกหมวดหมู่ปลายทางที่เปิดใช้งาน");
      setIsSubmitting(false);
      return;
    }

    const fields = createProductFieldsSchema.safeParse(productFields);
    if (!fields.success) {
      setError(
        fields.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join(" • "),
      );
      setIsSubmitting(false);
      return;
    }
    if (fields.data.status === "active" && !media.length) {
      setError("กรุณาเพิ่มรูปสินค้าอย่างน้อย 1 รูปก่อนเผยแพร่");
      setIsSubmitting(false);
      return;
    }

    try {
      const uploadResult = await uploadProductMedia(
        productId,
        media,
        (completed, total) =>
          setUploadProgress(`กำลังอัปโหลดรูป ${completed}/${total}`),
      );
      uploadedPaths = uploadResult.uploadedPaths;

      const payload = createProductSchema.safeParse({
        ...fields.data,
        media: uploadResult.media,
      });
      if (!payload.success) {
        throw new ProductSubmissionError(
          payload.error.issues.map((issue) => issue.message).join(" • "),
        );
      }

      let response: Response;
      try {
        response = await fetch(adminApiRoutes.products, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload.data),
        });
      } catch {
        throw new ProductConnectionError();
      }

      let body: unknown;
      try {
        body = await response.json();
      } catch {
        if (!response.ok && response.status < 500) {
          throw new ProductSubmissionError(
            `ไม่สามารถบันทึกสินค้าได้ (${response.status})`,
          );
        }
        throw new ProductConnectionError();
      }

      if (!response.ok) {
        const parsed = productErrorResponseSchema.safeParse(body);
        const errorBody = parsed.success ? parsed.data : undefined;
        const details = errorBody?.errors
          ?.map((issue) => issue.message)
          .join(" • ");
        throw new ProductSubmissionError(
          details ||
            errorBody?.detail ||
            errorBody?.error?.message ||
            "ไม่สามารถบันทึกสินค้าได้",
        );
      }

      const created = productCreatedResponseSchema.safeParse(body);
      if (!created.success || created.data.data.productId !== productId) {
        throw new ProductConnectionError();
      }

      await invalidate(["products", "product", "inventory", "dashboard"]);
      router.push(
        `/admin/products?created=${encodeURIComponent(created.data.data.productId)}`,
      );
      router.refresh();
    } catch (submissionError) {
      if (submissionError instanceof ProductSubmissionError) {
        try {
          await removeUploadedProductMedia(uploadedPaths);
        } catch {
          setError(
            `${submissionError.message} • ล้างรูปที่อัปโหลดไม่สำเร็จ กรุณาลองใหม่ภายหลัง`,
          );
          return;
        }
      }

      if (
        submissionError instanceof ProductSubmissionError ||
        submissionError instanceof ProductMediaUploadError ||
        submissionError instanceof ProductConnectionError
      ) {
        setError(submissionError.message);
      } else {
        setError("ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองอีกครั้ง");
      }
    } finally {
      setUploadProgress("");
      setIsSubmitting(false);
    }
  }

  return (
    <form className="product-form" onSubmit={handleSubmit} noValidate>
      {error ? (
        <div className="alert alert-error" role="alert">
          <strong>ยังบันทึกสินค้าไม่ได้</strong>
          <span>{error}</span>
        </div>
      ) : null}

      <fieldset className="product-form-fieldset" disabled={isSubmitting}>
        <div className="product-form-layout">
          <ProductMediaPicker
            value={media}
            onChange={setMedia}
            disabled={isSubmitting}
            number="01"
          />
          <ProductBasicFields categoryOptions={categoryOptions} number="02" />
          <LocalizedProductFields locale="thai" language="ไทย" number="03" />
          <LocalizedProductFields
            locale="english"
            language="English"
            number="04"
          />
        </div>
      </fieldset>

      <div className="form-actions">
        <Link className="button button-secondary" href="/admin/products">
          ยกเลิก
        </Link>
        <button className="button button-primary" disabled={isSubmitting}>
          {isSubmitting ? uploadProgress || "กำลังบันทึก…" : "บันทึกสินค้า"}
        </button>
      </div>
    </form>
  );
}
