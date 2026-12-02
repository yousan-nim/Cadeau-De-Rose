import "client-only";

import {
  adminApiRoutes,
  productMediaUploadRoute,
} from "@/lib/http/routes";

import type { ProductMediaMimeType } from "./media";
import type { ProductMediaInput } from "./types";

export type ProductMediaUploadDraft = {
  id: string;
  file: File;
  thaiAltText: string;
  englishAltText: string;
};

export class ProductMediaUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductMediaUploadError";
  }
}

export async function uploadProductMedia(
  productId: string,
  drafts: ProductMediaUploadDraft[],
  onProgress: (completed: number, total: number) => void,
) {
  const uploadedPaths: string[] = [];
  const media: ProductMediaInput[] = [];

  try {
    for (const [index, draft] of drafts.entries()) {
      const response = await fetch(
        productMediaUploadRoute(productId, draft.id),
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": draft.file.type },
          body: draft.file,
        },
      );
      const body = (await response.json().catch(() => null)) as {
        data?: Omit<ProductMediaInput, "thaiAltText" | "englishAltText">;
      } | null;

      if (!response.ok || !body?.data) {
        throw new ProductMediaUploadError(
          `อัปโหลด “${draft.file.name}” ไม่สำเร็จ กรุณาลองอีกครั้ง`,
        );
      }

      uploadedPaths.push(body.data.storagePath);
      media.push({
        ...body.data,
        mimeType: body.data.mimeType as ProductMediaMimeType,
        thaiAltText: draft.thaiAltText,
        englishAltText: draft.englishAltText,
      });
      onProgress(index + 1, drafts.length);
    }

    return { media, uploadedPaths };
  } catch (error) {
    await removeUploadedProductMedia(uploadedPaths);
    throw error;
  }
}

export async function removeUploadedProductMedia(storagePaths: string[]) {
  if (!storagePaths.length) return;

  await fetch(adminApiRoutes.productMedia, {
    method: "DELETE",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ storagePaths }),
  });
}
