"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { adminApiRoutes } from "@/lib/http/routes";
import {
  parseProductDetailResponse,
  productMediaUrl,
  type ProductDetail,
} from "@/modules/catalog/product-detail";

const productCache = new Map<
  string,
  { expiresAt: number; request: Promise<ProductDetail> }
>();

function loadProduct(productId: string) {
  const cached = productCache.get(productId);
  if (cached && cached.expiresAt > Date.now()) return cached.request;
  const request = fetch(
    `${adminApiRoutes.products}/${encodeURIComponent(productId)}`,
    { credentials: "include", cache: "no-store" },
  ).then(async (response) => {
    if (!response.ok) throw new Error("Unable to load product image");
    return parseProductDetailResponse(await response.json());
  });
  if (productCache.size >= 100)
    productCache.delete(productCache.keys().next().value!);
  productCache.set(productId, { expiresAt: Date.now() + 30_000, request });
  return request;
}

export function InventoryProductImage({
  productId,
  variantId,
  sku,
  storageBaseUrl,
  revision,
}: {
  productId: string;
  variantId: string;
  sku: string;
  storageBaseUrl?: string;
  revision: number;
}) {
  const container = useRef<HTMLSpanElement>(null);
  const [image, setImage] = useState<{
    key: string;
    url: string | null;
    label: string;
  }>();
  const imageKey = `${productId}/${variantId}/${revision}`;
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const product = await loadProduct(productId);
        const variant = product.variants.find((item) => item.id === variantId);
        const candidates = [
          ...(variant?.mediaIds.flatMap((id) =>
            product.media.filter((item) => item.id === id),
          ) ?? []),
          ...product.media,
        ];
        const media = candidates.find((item) =>
          productMediaUrl(item, storageBaseUrl),
        );
        if (active)
          setImage({
            key: imageKey,
            url: media ? productMediaUrl(media, storageBaseUrl) : null,
            label: media?.thaiAltText || media?.englishAltText || sku,
          });
      } catch {
        if (active) setImage({ key: imageKey, url: null, label: sku });
      }
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          void load();
        }
      },
      { rootMargin: "150px" },
    );
    if (container.current) observer.observe(container.current);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [productId, variantId, sku, storageBaseUrl, revision, imageKey]);

  const current = image?.key === imageKey ? image : undefined;
  return (
    <span ref={container} className="inventory-product-image">
      {current?.url ? (
        <Image
          unoptimized
          src={current.url}
          alt={current.label}
          width={56}
          height={70}
          onError={() => setImage({ ...current, url: null })}
        />
      ) : (
        <span>{current ? "ไม่มีรูป" : "กำลังโหลด"}</span>
      )}
    </span>
  );
}
