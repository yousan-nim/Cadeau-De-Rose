"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ProductMediaPicker,
  type ProductMediaDraft,
} from "@/components/admin/product-media-picker";
import {
  LocalizedProductFields,
  ProductBasicFields,
} from "@/components/admin/product-fields";
import { adminApiRoutes } from "@/lib/http/routes";
import {
  ProductMediaUploadError,
  removeUploadedProductMedia,
  uploadProductMedia,
} from "@/modules/catalog/media-upload";

type ProductApiResponse = {
  data?: { productId?: string };
  error?: { message?: string };
};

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

export function ProductForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [media, setMedia] = useState<ProductMediaDraft[]>([]);
  const [uploadProgress, setUploadProgress] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setUploadProgress("");
    setIsSubmitting(true);
    const form = new FormData(event.currentTarget);
    const productId = crypto.randomUUID();
    let uploadedPaths: string[] = [];

    const productFields = {
      productId,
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

    try {
      const uploadResult = await uploadProductMedia(
        productId,
        media,
        (completed, total) =>
          setUploadProgress(`กำลังอัปโหลดรูป ${completed}/${total}`),
      );
      uploadedPaths = uploadResult.uploadedPaths;

      let response: Response;
      try {
        response = await fetch(adminApiRoutes.products, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...productFields, media: uploadResult.media }),
        });
      } catch {
        throw new ProductConnectionError();
      }

      let body: ProductApiResponse;
      try {
        body = (await response.json()) as ProductApiResponse;
      } catch {
        throw new ProductConnectionError();
      }

      if (!response.ok) {
        throw new ProductSubmissionError(
          body.error?.message ?? "ไม่สามารถบันทึกสินค้าได้",
        );
      }

      if (!body.data?.productId) throw new ProductConnectionError();

      router.push(
        `/admin/products?created=${encodeURIComponent(body.data.productId)}`,
      );
      router.refresh();
    } catch (submissionError) {
      if (submissionError instanceof ProductSubmissionError) {
        await removeUploadedProductMedia(uploadedPaths);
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

      <ProductBasicFields />

      <LocalizedProductFields locale="thai" language="ไทย" number="02" />
      <LocalizedProductFields locale="english" language="English" number="03" />
      <ProductMediaPicker
        value={media}
        onChange={setMedia}
        disabled={isSubmitting}
      />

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
