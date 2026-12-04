import { z } from "zod";

const count = z.number().int().nonnegative();
const balance = z.number().int().nullable();
const timestamp = z.iso.datetime({ offset: true });
const totals = z.object({
  ordersCreated: count,
  placedOrders: count,
  cancelledOrders: count,
  paidAmount: balance,
  refundedAmount: balance,
  netReceivedAmount: balance,
});
export const dashboardResponseSchema = z.object({
  data: z.object({
    generatedAt: timestamp,
    timezone: z.literal("Asia/Bangkok"),
    currency: z.literal("THB"),
    includeDemo: z.boolean(),
    period: z.object({
      dateFrom: z.iso.date(),
      dateTo: z.iso.date(),
      startAt: timestamp,
      endBefore: timestamp,
    }),
    permissions: z.object({ canViewFinancials: z.boolean() }),
    summary: totals,
    daily: z.array(totals.extend({ date: z.iso.date() })),
    workQueue: z.object({
      draftOrders: count,
      pendingPaymentOrders: count,
      confirmedOrders: count,
      processingOrders: count,
      awaitingShipmentOrders: count,
      unfulfilledOrders: count,
    }),
    inventory: z.object({
      trackedVariants: count,
      untrackedVariants: count,
      quantityOnHand: balance,
      quantityReserved: balance,
      quantityAvailable: balance,
      lowStockVariants: count,
      outOfStockVariants: count,
      lowStockItems: z.array(
        z.object({
          inventoryItemId: z.uuid(),
          productId: z.uuid(),
          variantId: z.uuid(),
          productName: z.string(),
          sku: z.string(),
          locationId: z.uuid(),
          locationName: z.string(),
          quantityOnHand: z.number().int(),
          quantityReserved: z.number().int(),
          quantityAvailable: z.number().int(),
          lowStockThreshold: z.number().int(),
        }),
      ),
    }),
    recentOrders: z.array(
      z.object({
        id: z.uuid(),
        orderNumber: z.string(),
        customerName: z.string().nullable(),
        orderStatus: z.string(),
        paymentStatus: z.string(),
        fulfillmentStatus: z.string(),
        totalAmount: balance,
        createdAt: timestamp,
      }),
    ),
    topProducts: z.array(
      z.object({
        productId: z.uuid(),
        productName: z.string(),
        quantitySold: count,
      }),
    ),
  }),
});

export type DashboardData = z.infer<typeof dashboardResponseSchema>["data"];
export type DashboardDay = DashboardData["daily"][number];

export function parseDashboardResponse(value: unknown): DashboardData {
  const { data } = dashboardResponseSchema.parse(value);
  if (data.permissions.canViewFinancials) return data;
  const hidden = {
    paidAmount: null,
    refundedAmount: null,
    netReceivedAmount: null,
  };
  return {
    ...data,
    summary: { ...data.summary, ...hidden },
    daily: data.daily.map((day) => ({ ...day, ...hidden })),
    recentOrders: data.recentOrders.map((order) => ({
      ...order,
      totalAmount: null,
    })),
  };
}
