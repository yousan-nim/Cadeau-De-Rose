import { redirect } from "next/navigation";
import { OrderCreate } from "@/components/admin/orders/order-create";
import { canOperateOrders } from "@/lib/auth/authorize";
import { getCurrentStaff } from "@/lib/auth/staff-session";

export default async function NewOrderPage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  if (!canOperateOrders(staff)) redirect("/admin/orders");
  return <OrderCreate />;
}
