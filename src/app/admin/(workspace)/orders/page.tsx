import { redirect } from "next/navigation";
import { OrdersList } from "@/components/admin/orders/orders-list";
import { getCurrentStaff } from "@/lib/auth/staff-session";
import { canOperateOrders } from "@/lib/auth/authorize";
import { orderListQuery } from "@/modules/orders/query";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  return (
    <OrdersList
      query={orderListQuery(await searchParams)}
      canCreate={canOperateOrders(staff)}
    />
  );
}
