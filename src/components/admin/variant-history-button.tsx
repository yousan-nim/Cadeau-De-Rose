"use client";

import { useState } from "react";
import { InventoryModal } from "./inventory-modal";
import { MovementHistory } from "./inventory-workspace";

export function VariantHistoryButton({
  variantId,
  sku,
}: {
  variantId: string;
  sku: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="button button-secondary button-compact"
        onClick={() => setOpen(true)}
      >
        ดูประวัติสต็อก
      </button>
      {open ? (
        <InventoryModal busy={false} onClose={() => setOpen(false)}>
          <header className="inventory-selection-heading">
            <div>
              <h2 id="inventory-modal-title">{sku}</h2>
              <p>ประวัติเพิ่ม / ลดสินค้า · ทุกคลัง</p>
            </div>
            <button className="text-button" onClick={() => setOpen(false)}>
              ปิด
            </button>
          </header>
          <MovementHistory item={{ variantId, sku }} revision={0} />
        </InventoryModal>
      ) : null}
    </>
  );
}
