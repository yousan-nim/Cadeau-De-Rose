import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductListContent } from "@/components/admin/product-list-content";
import { canManageProducts } from "@/lib/auth/authorize";
import { getCurrentStaff } from "@/lib/auth/staff-session";
import {
  normalizeProductListQuery,
  type ProductListSearchParams,
} from "@/modules/catalog/product-list";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<ProductListSearchParams>;
}) {
  const [staff, params] = await Promise.all([getCurrentStaff(), searchParams]);
  if (!staff) redirect("/admin/login");
  return (
    <AdminShell staff={staff}>
      <ProductListContent
        query={normalizeProductListQuery(params)}
        canCreate={canManageProducts(staff)}
        created={
          typeof params.created === "string" ? params.created : undefined
        }
      />
    </AdminShell>
  );
}
