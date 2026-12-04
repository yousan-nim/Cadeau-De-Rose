import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  dashboardQueryFromParams,
  dashboardQuerySchema,
  dashboardQueryString,
} from "../../../src/modules/dashboard/query";
import { parseDashboardResponse } from "../../../src/modules/dashboard/schemas";
import { DashboardView } from "../../../src/components/admin/dashboard/dashboard-view";
import { orderMoney } from "../../../src/modules/orders/presentation";

const id = "11111111-1111-4111-8111-111111111111";
function response() {
  return {
    data: {
      generatedAt: "2026-12-04T10:00:00Z",
      timezone: "Asia/Bangkok",
      currency: "THB",
      includeDemo: false,
      period: {
        dateFrom: "2026-12-03",
        dateTo: "2026-12-04",
        startAt: "2026-12-02T17:00:00Z",
        endBefore: "2026-12-04T17:00:00Z",
      },
      permissions: { canViewFinancials: true },
      summary: {
        ordersCreated: 2,
        placedOrders: 1,
        cancelledOrders: 0,
        paidAmount: 1000,
        refundedAmount: 1500,
        netReceivedAmount: -500,
      },
      daily: [
        {
          date: "2026-12-03",
          ordersCreated: 2,
          placedOrders: 1,
          cancelledOrders: 0,
          paidAmount: 1000,
          refundedAmount: 1500,
          netReceivedAmount: -500,
        },
        {
          date: "2026-12-04",
          ordersCreated: 0,
          placedOrders: 0,
          cancelledOrders: 0,
          paidAmount: 0,
          refundedAmount: 0,
          netReceivedAmount: 0,
        },
      ],
      workQueue: {
        draftOrders: 1,
        pendingPaymentOrders: 2,
        confirmedOrders: 3,
        processingOrders: 1,
        awaitingShipmentOrders: 4,
        unfulfilledOrders: 4,
      },
      inventory: {
        trackedVariants: 5,
        untrackedVariants: 0,
        quantityOnHand: 100,
        quantityReserved: 2,
        quantityAvailable: 98,
        lowStockVariants: 1,
        outOfStockVariants: 0,
        lowStockItems: [
          {
            inventoryItemId: id,
            productId: id,
            variantId: id,
            productName: "Classic Dress",
            sku: "CDR-001-S",
            locationId: id,
            locationName: "Bangkok",
            quantityOnHand: 4,
            quantityReserved: 1,
            quantityAvailable: 3,
            lowStockThreshold: 5,
          },
        ],
      },
      recentOrders: [
        {
          id,
          orderNumber: "CDR-ORDER-1",
          customerName: null,
          orderStatus: "confirmed",
          paymentStatus: "paid",
          fulfillmentStatus: "unfulfilled",
          totalAmount: 104860,
          createdAt: "2026-12-04T09:00:00Z",
        },
      ],
      topProducts: [
        { productId: id, productName: "Classic Dress", quantitySold: 2 },
      ],
      ordersToday: 987654,
      revenueTodayAmount: 99999999,
      newCustomersToday: null,
    },
  };
}

describe("dashboard date queries", () => {
  it("leaves today resolution to the Bangkok API and excludes demo by default", () => {
    expect(dashboardQueryFromParams({})).toBe("includeDemo=false");
  });
  it("supports one supplied date and explicit demo inclusion", () => {
    expect(
      dashboardQueryString(
        dashboardQuerySchema.parse({
          dateFrom: "2026-12-04",
          includeDemo: true,
        }),
      ),
    ).toBe("dateFrom=2026-12-04&includeDemo=true");
    expect(
      dashboardQuerySchema.safeParse({ dateTo: "2030-01-01" }).success,
    ).toBe(true);
  });
  it("accepts exactly 93 inclusive days and rejects a longer or reversed period", () => {
    expect(
      dashboardQuerySchema.safeParse({
        dateFrom: "2026-01-01",
        dateTo: "2026-04-03",
      }).success,
    ).toBe(true);
    expect(
      dashboardQuerySchema.safeParse({
        dateFrom: "2026-01-01",
        dateTo: "2026-04-04",
      }).success,
    ).toBe(false);
    expect(
      dashboardQuerySchema.safeParse({
        dateFrom: "2026-12-04",
        dateTo: "2026-12-01",
      }).success,
    ).toBe(false);
  });
  it("rejects invalid calendar dates, duplicate keys and invalid booleans", () => {
    expect(dashboardQueryFromParams({ dateFrom: "2026-02-30" })).toBeNull();
    expect(
      dashboardQueryFromParams({ dateFrom: ["2026-12-01", "2026-12-04"] }),
    ).toBeNull();
    expect(dashboardQueryFromParams({ includeDemo: "yes" })).toBeNull();
  });
});

describe("dashboard data and display", () => {
  it("uses selected-period totals, retains zero days and formats negative receipts", () => {
    const data = parseDashboardResponse(response());
    expect(data.daily).toHaveLength(2);
    expect(data.daily[1]?.ordersCreated).toBe(0);
    expect(data.summary.netReceivedAmount).toBe(-500);
    const html = renderToStaticMarkup(<DashboardView data={data} />);
    expect(html).toContain(orderMoney(-500));
    expect(html).toContain("ไม่ใช่กำไร");
    expect(html).not.toContain("987,654");
    expect(html).not.toContain(orderMoney(99999999));
  });
  it("removes and hides financial fields when the API denies financial access", () => {
    const body = response();
    body.data.permissions.canViewFinancials = false;
    const data = parseDashboardResponse(body);
    expect(data.summary.paidAmount).toBeNull();
    expect(data.daily.every((day) => day.netReceivedAmount === null)).toBe(
      true,
    );
    expect(data.recentOrders[0]?.totalAmount).toBeNull();
    const html = renderToStaticMarkup(<DashboardView data={data} />);
    expect(html).not.toContain("เงินรับสำเร็จ");
    expect(html).not.toContain("เงินรับและเงินคืนรายวัน");
    expect(html).not.toContain("฿");
    expect(html).toContain("สต็อกปัจจุบัน");
    expect(html).toContain("CDR-ORDER-1");
  });
  it("does not convert untracked stock to zero and supports empty datasets", () => {
    const data = parseDashboardResponse(response());
    data.inventory.quantityOnHand = null;
    data.inventory.quantityReserved = null;
    data.inventory.quantityAvailable = null;
    data.inventory.lowStockItems = [];
    data.recentOrders = [];
    data.topProducts = [];
    const html = renderToStaticMarkup(<DashboardView data={data} />);
    expect(html).toContain("ไม่ติดตามสต็อก");
    expect(html).toContain("ยังไม่มีคำสั่งซื้อในช่วงวันที่เลือก");
    expect(html).toContain("ยังไม่มีสินค้าขายดีในช่วงวันที่เลือก");
  });
  it("links recent orders, products and stock to existing screens", () => {
    const html = renderToStaticMarkup(
      <DashboardView data={parseDashboardResponse(response())} />,
    );
    expect(html).toContain(`/admin/orders/${id}`);
    expect(html).toContain(`/admin/products/${id}`);
    expect(html).toContain("/admin/inventory");
    expect(html).toContain("แต่ละกลุ่มอาจซ้อนกัน");
  });
});
