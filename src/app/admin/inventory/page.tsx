import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { InventoryWorkspace } from "@/components/admin/inventory-workspace";
import { getCurrentStaff } from "@/lib/auth/staff-session";
import { canAdjustInventory } from "@/lib/auth/authorize";

export default async function InventoryPage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  return (
    <AdminShell staff={staff}>
      <main className="admin-page">
        <header className="admin-page-header">
          <div>
            <p className="eyebrow">Inventory</p>
            <h1>คลังสินค้า</h1>
            <p>ยอดคงเหลือแยก SKU และคลัง พร้อมประวัติความเคลื่อนไหว</p>
          </div>
        </header>
        <InventoryWorkspace
          canAdjust={canAdjustInventory(staff)}
          storageBaseUrl={process.env.SUPABASE_URL}
        />
      </main>
    </AdminShell>
  );
}
