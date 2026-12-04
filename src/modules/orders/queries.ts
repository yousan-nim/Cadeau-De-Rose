"use client";
import { adminApiRoutes } from "@/lib/http/routes";
import { useAdminQuery } from "@/lib/admin-api/use-admin-query";
import { orderDetailResponseSchema, ordersListSchema } from "./schemas";

export function useOrders(query: string) {
  return useAdminQuery(
    "orders",
    query,
    `${adminApiRoutes.orders}?${query}`,
    (v) => ordersListSchema.parse(v),
    15_000,
  );
}
export function useOrder(id: string) {
  return useAdminQuery(
    "order",
    id,
    `${adminApiRoutes.orders}/${encodeURIComponent(id)}`,
    (v) => orderDetailResponseSchema.parse(v).data,
    15_000,
  );
}
