import type { InventorySummary } from "@/modules/catalog/inventory-summary";

export function ProductStock({ inventory }: { inventory?: InventorySummary }) {
  const quantity = (value: number | null) =>
    value === null ? "ไม่มีข้อมูลสต็อก" : `${value.toLocaleString("th-TH")} ชิ้น`;
  if (!inventory) return <span className="table-muted">ไม่มีข้อมูลสต็อก</span>;
  return (
    <div className="product-stock">
      <strong>{quantity(inventory.quantityAvailable)}</strong>
      {inventory.quantityAvailable === null ? (
        <small>ยังไม่ได้ติดตามหรือตั้งค่าสต็อก</small>
      ) : null}
      <small>ในคลัง: {quantity(inventory.quantityOnHand)}</small>
      <small>ถูกจอง: {quantity(inventory.quantityReserved)}</small>
      {inventory.trackedItemCount > 0 && inventory.untrackedItemCount > 0 ? (
        <small>ยอดเฉพาะรายการที่ติดตามสต็อก</small>
      ) : null}
    </div>
  );
}
