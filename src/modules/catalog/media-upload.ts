import "client-only";

import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

import {
  buildProductMediaPath,
  productMediaBucket,
  type ProductMediaMimeType,
} from "./media";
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

async function readImageDimensions(file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    const dimensions = { width: bitmap.width, height: bitmap.height };
    bitmap.close();

    if (
      dimensions.width < 1 ||
      dimensions.height < 1 ||
      dimensions.width > 30_000 ||
      dimensions.height > 30_000
    ) {
      throw new Error("Invalid image dimensions");
    }

    return dimensions;
  } catch {
    throw new ProductMediaUploadError(
      `ไม่สามารถอ่านไฟล์ “${file.name}” ได้ กรุณาเลือกรูปใหม่`,
    );
  }
}

export async function uploadProductMedia(
  productId: string,
  drafts: ProductMediaUploadDraft[],
  onProgress: (completed: number, total: number) => void,
) {
  const supabase = createBrowserSupabaseClient();
  const uploadedPaths: string[] = [];
  const media: ProductMediaInput[] = [];

  try {
    for (const [index, draft] of drafts.entries()) {
      const dimensions = await readImageDimensions(draft.file);
      const storagePath = buildProductMediaPath(
        productId,
        draft.id,
        draft.file.type as ProductMediaMimeType,
      );
      const { error } = await supabase.storage
        .from(productMediaBucket)
        .upload(storagePath, draft.file, {
          cacheControl: "31536000",
          contentType: draft.file.type,
          upsert: false,
        });

      if (error) {
        throw new ProductMediaUploadError(
          `อัปโหลด “${draft.file.name}” ไม่สำเร็จ กรุณาลองอีกครั้ง`,
        );
      }

      uploadedPaths.push(storagePath);
      media.push({
        id: draft.id,
        storagePath,
        mimeType: draft.file.type as ProductMediaMimeType,
        fileSize: draft.file.size,
        ...dimensions,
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

  const supabase = createBrowserSupabaseClient();
  await supabase.storage.from(productMediaBucket).remove(storagePaths);
}
