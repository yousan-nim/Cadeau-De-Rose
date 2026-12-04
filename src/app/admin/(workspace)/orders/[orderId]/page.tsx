import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { OrderDetailContent } from "@/components/admin/orders/order-detail";
import { getCurrentStaff } from "@/lib/auth/staff-session";
import { canOperateOrders, canEditOrders } from "@/lib/auth/authorize";

export default async function OrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  const { orderId } = await params;
  if (!z.uuid().safeParse(orderId).success) notFound();
  return (
    <OrderDetailContent
      key={orderId}
      orderId={orderId}
      canOperate={canOperateOrders(staff)}
      canEdit={canEditOrders(staff)}
      storageBaseUrl={process.env.SUPABASE_URL}
    />
  );
}
