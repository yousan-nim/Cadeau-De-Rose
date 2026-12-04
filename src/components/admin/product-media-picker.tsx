"use client";

import Image from "next/image";
import { type ChangeEvent, useEffect, useRef, useState } from "react";

import {
  isProductMediaMimeType,
  productMediaMaximumBytes,
  productMediaMaximumFiles,
  productMediaMimeTypes,
} from "@/modules/catalog/media";

export type ProductMediaDraft = {
  id: string;
  file: File;
  previewUrl: string;
  thaiAltText: string;
  englishAltText: string;
};

type ProductMediaPickerProps = Readonly<{
  value: ProductMediaDraft[];
  onChange: (nextValue: ProductMediaDraft[]) => void;
  disabled?: boolean;
  number?: string;
}>;

const maximumMegabytes = productMediaMaximumBytes / 1024 / 1024;

export function ProductMediaPicker({
  value,
  onChange,
  disabled = false,
  number = "04",
}: ProductMediaPickerProps) {
  const [error, setError] = useState("");
  const latestValue = useRef(value);

  useEffect(() => {
    latestValue.current = value;
  }, [value]);

  useEffect(
    () => () => {
      latestValue.current.forEach((item) =>
        URL.revokeObjectURL(item.previewUrl),
      );
    },
    [],
  );

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError("");

    if (!selectedFiles.length) return;

    if (value.length + selectedFiles.length > productMediaMaximumFiles) {
      setError(`ใส่รูปสินค้าได้สูงสุด ${productMediaMaximumFiles} รูป`);
      return;
    }

    const invalidType = selectedFiles.find(
      (file) => !isProductMediaMimeType(file.type),
    );
    if (invalidType) {
      setError(`ไฟล์ “${invalidType.name}” ต้องเป็น JPG, PNG หรือ WebP เท่านั้น`);
      return;
    }

    const invalidSize = selectedFiles.find(
      (file) => file.size < 1 || file.size > productMediaMaximumBytes,
    );
    if (invalidSize) {
      setError(
        `ไฟล์ “${invalidSize.name}” ต้องมีขนาดไม่เกิน ${maximumMegabytes} MB`,
      );
      return;
    }

    const nextItems = selectedFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      thaiAltText: "",
      englishAltText: "",
    }));
    onChange([...value, ...nextItems]);
  }

  function removeItem(index: number) {
    URL.revokeObjectURL(value[index].previewUrl);
    onChange(value.filter((_, currentIndex) => currentIndex !== index));
  }

  function moveItem(index: number, direction: -1 | 1) {
    const destination = index + direction;
    if (destination < 0 || destination >= value.length) return;

    const nextValue = [...value];
    [nextValue[index], nextValue[destination]] = [
      nextValue[destination],
      nextValue[index],
    ];
    onChange(nextValue);
  }

  function updateAltText(
    index: number,
    field: "thaiAltText" | "englishAltText",
    nextText: string,
  ) {
    onChange(
      value.map((item, currentIndex) =>
        currentIndex === index ? { ...item, [field]: nextText } : item,
      ),
    );
  }

  return (
    <section className="form-section" aria-labelledby="product-media-heading">
      <div className="form-section-heading">
        <p className="section-number">{number}</p>
        <div>
          <h2 id="product-media-heading">รูปสินค้า</h2>
          <p>รูปแรกจะเป็นภาพปก สามารถเรียงลำดับใหม่ได้</p>
        </div>
      </div>

      <div className="product-media-field">
        <label className="product-media-dropzone">
          <span>เลือกรูปสินค้าหลายรูป</span>
          <small>
            JPG, PNG หรือ WebP · ไม่เกิน {maximumMegabytes} MB ต่อรูป · สูงสุด{" "}
            {productMediaMaximumFiles} รูป
          </small>
          <input
            type="file"
            accept={productMediaMimeTypes.join(",")}
            multiple
            disabled={disabled || value.length >= productMediaMaximumFiles}
            onChange={handleFiles}
          />
        </label>

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        {value.length ? (
          <div className="product-media-grid">
            {value.map((item, index) => (
              <article className="product-media-card" key={item.id}>
                <div className="product-media-preview">
                  <Image
                    src={item.previewUrl}
                    alt={item.thaiAltText || `ตัวอย่างรูปสินค้าลำดับ ${index + 1}`}
                    fill
                    sizes="(max-width: 640px) 100vw, 280px"
                    unoptimized
                  />
                  <span>{index === 0 ? "ภาพปก" : `ลำดับ ${index + 1}`}</span>
                </div>

                <div className="product-media-card-body">
                  <p className="product-media-filename" title={item.file.name}>
                    {item.file.name}
                  </p>
                  <div className="form-field">
                    <label htmlFor={`media-th-alt-${item.id}`}>
                      คำอธิบายรูป (ไทย)
                    </label>
                    <input
                      id={`media-th-alt-${item.id}`}
                      value={item.thaiAltText}
                      maxLength={500}
                      disabled={disabled}
                      onChange={(event) =>
                        updateAltText(index, "thaiAltText", event.target.value)
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor={`media-en-alt-${item.id}`}>
                      Image alt text (English)
                    </label>
                    <input
                      id={`media-en-alt-${item.id}`}
                      value={item.englishAltText}
                      maxLength={500}
                      disabled={disabled}
                      onChange={(event) =>
                        updateAltText(
                          index,
                          "englishAltText",
                          event.target.value,
                        )
                      }
                    />
                  </div>

                  <div className="product-media-actions">
                    <button
                      type="button"
                      className="text-button"
                      disabled={disabled || index === 0}
                      onClick={() => moveItem(index, -1)}
                    >
                      ก่อนหน้า
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      disabled={disabled || index === value.length - 1}
                      onClick={() => moveItem(index, 1)}
                    >
                      ถัดไป
                    </button>
                    <button
                      type="button"
                      className="text-button product-media-remove"
                      disabled={disabled}
                      onClick={() => removeItem(index)}
                    >
                      ลบรูป
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="product-media-empty">ยังไม่ได้เลือกรูปสินค้า</p>
        )}
      </div>
    </section>
  );
}
