import { z } from "zod";

import {
  buildProductMediaPath,
  productMediaMaximumBytes,
  productMediaMaximumFiles,
  productMediaMimeTypes,
} from "./media";
import { productStatuses } from "./types";

const internalCode = z
  .string()
  .trim()
  .toUpperCase()
  .min(2)
  .max(64)
  .regex(/^[A-Z0-9][A-Z0-9_-]*$/, "ใช้ได้เฉพาะ A-Z, 0-9, _ และ -");

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(160)
  .regex(
    /^[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:-[\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*$/u,
    "Slug ใช้ตัวอักษร ตัวเลข และขีดกลางได้เท่านั้น",
  );

const localizedProduct = z
  .object({
    name: z.string().trim().min(1).max(200),
    slug,
    shortDescription: z.string().trim().max(500),
    description: z.string().trim().max(10_000),
  })
  .strict();

const priceBaht = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/, "กรอกราคาเป็นบาทไม่เกิน 2 ตำแหน่ง")
  .refine((value) => value !== "0" && value !== "0.0" && value !== "0.00", {
    message: "ราคาต้องมากกว่า 0",
  });

const productMedia = z
  .object({
    id: z.string().uuid(),
    storagePath: z.string().trim().min(1).max(240),
    mimeType: z.enum(productMediaMimeTypes),
    fileSize: z.number().int().positive().max(productMediaMaximumBytes),
    width: z.number().int().positive().max(30_000),
    height: z.number().int().positive().max(30_000),
    thaiAltText: z.string().trim().max(500),
    englishAltText: z.string().trim().max(500),
  })
  .strict();

export const createProductFieldsSchema = z
  .object({
    productId: z.string().uuid(),
    categoryId: z.string().uuid(),
    productCode: internalCode,
    internalName: z.string().trim().min(1).max(200),
    productType: z.string().trim().max(80).default(""),
    status: z.enum(productStatuses),
    sku: internalCode,
    priceBaht,
    thai: localizedProduct,
    english: localizedProduct,
  })
  .strict()
  .superRefine((product, context) => {
    if (product.status !== "active") return;
    for (const locale of ["thai", "english"] as const) {
      if (!product[locale].description) {
        context.addIssue({
          code: "custom",
          path: [locale, "description"],
          message: `กรุณาใส่รายละเอียดสินค้า${locale === "thai" ? "ภาษาไทย" : "ภาษาอังกฤษ"}ก่อนเผยแพร่`,
        });
      }
    }
  });

export const createProductSchema = createProductFieldsSchema
  .safeExtend({ media: z.array(productMedia).max(productMediaMaximumFiles) })
  .superRefine((product, context) => {
    if (product.status === "active" && !product.media.length) {
      context.addIssue({
        code: "custom",
        path: ["media"],
        message: "กรุณาเพิ่มรูปสินค้าอย่างน้อย 1 รูปก่อนเผยแพร่",
      });
    }
    const mediaIds = new Set<string>();

    product.media.forEach((media, index) => {
      if (mediaIds.has(media.id)) {
        context.addIssue({
          code: "custom",
          path: ["media", index, "id"],
          message: "รูปสินค้าแต่ละรูปต้องมีรหัสไม่ซ้ำกัน",
        });
      }
      mediaIds.add(media.id);

      const expectedPath = buildProductMediaPath(
        product.productId,
        media.id,
        media.mimeType,
      );
      if (media.storagePath !== expectedPath) {
        context.addIssue({
          code: "custom",
          path: ["media", index, "storagePath"],
          message: "ตำแหน่งไฟล์รูปไม่ตรงกับสินค้า",
        });
      }
    });
  });

export type CreateProductInput = z.infer<typeof createProductSchema>;
