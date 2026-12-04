"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { productMediaUrl } from "@/modules/catalog/product-detail";
import { useProductQuery } from "@/modules/catalog/queries";

export function InventoryProductImage({
  productId,
  variantId,
  sku,
  storageBaseUrl,
}: {
  productId: string;
  variantId: string;
  sku: string;
  storageBaseUrl?: string;
}) {
  const container = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const result = useProductQuery(productId, visible);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "150px" },
    );
    if (container.current) observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  const product = result.data;
  const variant = product?.variants.find((item) => item.id === variantId);
  const candidates = product
    ? [
        ...(variant?.mediaIds.flatMap((id) =>
          product.media.filter((item) => item.id === id),
        ) ?? []),
        ...product.media,
      ]
    : [];
  const media = candidates.find((item) =>
    productMediaUrl(item, storageBaseUrl),
  );
  const url = media ? productMediaUrl(media, storageBaseUrl) : null;
  return (
    <span ref={container} className="inventory-product-image">
      {url && url !== failedUrl ? (
        <Image
          unoptimized
          src={url}
          alt={media?.thaiAltText || media?.englishAltText || sku}
          width={56}
          height={70}
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <span>{result.isPending ? "กำลังโหลด" : "ไม่มีรูป"}</span>
      )}
    </span>
  );
}
