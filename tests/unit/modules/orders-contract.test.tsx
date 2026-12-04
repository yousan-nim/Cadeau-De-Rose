import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  createOrderSchema,
  orderDetailResponseSchema,
  patchOrderSchema,
  transitionOrderSchema,
  cancelOrderSchema,
  addOrderNoteSchema,
} from "../../../src/modules/orders/schemas";
import {
  nextOrderTransition,
  canCancelOrder,
  orderMoney,
} from "../../../src/modules/orders/presentation";
import {
  prepareOrderCommand,
  sendOrderCommand,
  OrderCommandError,
} from "../../../src/modules/orders/commands";
import { orderListQuery } from "../../../src/modules/orders/query";
import {
  canOperateOrders,
  canEditOrders,
} from "../../../src/lib/auth/authorize";
import { staffRoles } from "../../../src/modules/staff/types";
import { OrderDetailView } from "../../../src/components/admin/orders/order-detail-view";

const id = "cd600000-0000-4000-8000-000000000002";
const time = "2026-12-04T08:00:00Z";
const detail = {
  data: {
    id,
    orderNumber: "DEMO-ORDER-002",
    orderStatus: "draft",
    paymentStatus: "unpaid",
    fulfillmentStatus: "unfulfilled",
    currency: "THB",
    locale: "th-TH",
    contactPhone: "0800000000",
    contactEmail: null,
    subtotalAmount: 98000,
    itemDiscountAmount: 0,
    orderDiscountAmount: 0,
    shippingAmount: 0,
    shippingDiscountAmount: 0,
    taxAmount: 6860,
    totalAmount: 104860,
    paidAmount: 0,
    refundedAmount: 0,
    outstandingAmount: 104860,
    version: 2,
    expiresAt: null,
    createdAt: time,
    updatedAt: time,
    items: [
      {
        id,
        productId: null,
        variantId: id,
        productName: "เสื้อยืด",
        variantName: "M",
        sku: "DEMO-M",
        unitPriceAmount: 49000,
        quantity: 2,
        subtotalAmount: 98000,
        discountAmount: 0,
        taxAmount: 6860,
        totalAmount: 104860,
        fulfillableQuantity: 2,
        fulfilledQuantity: 0,
        cancelledQuantity: 0,
        returnedQuantity: 0,
        refundedQuantity: 0,
        remainingToFulfill: 2,
      },
    ],
    addresses: [],
    discounts: [],
    taxes: [
      {
        id,
        taxName: "VAT 7%",
        taxRate: 7,
        taxAmount: 6860,
        isInclusive: false,
      },
    ],
    notes: [],
    statusHistory: [],
    payments: [],
    refunds: [],
    shipments: [],
    cancellations: [],
  },
};
const order = () => orderDetailResponseSchema.parse(detail).data;
const create = {
  contactPhone: "0800000000",
  warehouseId: id,
  items: [{ variantId: id, quantity: 2 }],
};

describe("order API boundary", () => {
  it("accepts backend totals and renders satang as baht", () => {
    const parsed = order();
    expect(parsed.taxAmount).toBe(6860);
    expect(orderMoney(parsed.totalAmount)).toContain("1,048.60");
    const html = renderToStaticMarkup(<OrderDetailView order={parsed} />);
    expect(html).toContain("1,048.60");
    expect(html).toContain("VAT 7%");
    expect(html).toContain("ตามสิทธิ์");
  });
  it("requires real identifiers, unique SKUs and bounded quantities for draft creation", () => {
    expect(createOrderSchema.parse(create).locale).toBe("th-TH");
    expect(
      createOrderSchema.safeParse({ ...create, warehouseId: "bad" }).success,
    ).toBe(false);
    expect(
      createOrderSchema.safeParse({
        ...create,
        items: [create.items[0], create.items[0]],
      }).success,
    ).toBe(false);
    for (const quantity of [0, 1001, 1.5])
      expect(
        createOrderSchema.safeParse({
          ...create,
          items: [{ variantId: id, quantity }],
        }).success,
      ).toBe(false);
  });
  it("rejects client-owned prices, authors and statuses", () => {
    for (const field of [
      "priceAmount",
      "taxAmount",
      "totalAmount",
      "status",
      "authorId",
    ])
      expect(
        createOrderSchema.safeParse({ ...create, [field]: 1 }).success,
      ).toBe(false);
    expect(
      addOrderNoteSchema.safeParse({ body: "note", authorId: id }).success,
    ).toBe(false);
  });
  it("supports explicit null clearing without allowing partial/null addresses", () => {
    expect(
      patchOrderSchema.parse({ expectedVersion: 2, contactEmail: null })
        .contactEmail,
    ).toBeNull();
    expect(
      patchOrderSchema.safeParse({ expectedVersion: 2, shippingAddress: null })
        .success,
    ).toBe(false);
    expect(
      patchOrderSchema.safeParse({
        expectedVersion: 2,
        shippingAddress: { recipientName: "ลูกค้า" },
      }).success,
    ).toBe(false);
    expect(patchOrderSchema.safeParse({ expectedVersion: 2 }).success).toBe(
      false,
    );
  });
  it("requires optimistic version and forbids workflow bypass", () => {
    expect(
      transitionOrderSchema.safeParse({ toStatus: "pending_payment" }).success,
    ).toBe(false);
    for (const toStatus of ["paid", "shipped", "cancelled"])
      expect(
        transitionOrderSchema.safeParse({ expectedVersion: 2, toStatus })
          .success,
      ).toBe(false);
    expect(
      cancelOrderSchema.safeParse({
        expectedVersion: 2,
        reason: "cancel",
        releaseInventory: false,
      }).success,
    ).toBe(false);
    expect(addOrderNoteSchema.safeParse({ body: " " }).success).toBe(false);
  });
  it("builds only supported query fields and ignores repeated values", () => {
    const query = new URLSearchParams(
      orderListQuery({
        search: " DEMO ",
        authorId: id,
        page: ["1", "2"],
        orderStatus: "draft",
      }),
    );
    expect(query.get("search")).toBe("DEMO");
    expect(query.get("page")).toBe("1");
    expect(query.has("authorId")).toBe(false);
  });
});

describe("order action eligibility", () => {
  it.each(staffRoles)(
    "restricts operator and support actions for %s",
    (role) => {
      expect(canOperateOrders({ role, status: "active" })).toBe(
        ["owner", "admin", "operations"].includes(role),
      );
      expect(canEditOrders({ role, status: "active" })).toBe(
        ["owner", "admin", "operations", "support"].includes(role),
      );
      expect(canEditOrders({ role, status: "suspended" })).toBe(false);
    },
  );
  it("allows only the next state and checks payment/delivery requirements", () => {
    const value = order();
    expect(nextOrderTransition(value)).toBe("pending_payment");
    value.orderStatus = "pending_payment";
    expect(nextOrderTransition(value)).toBeNull();
    value.payments = [{ id, method: "cod", status: "pending" }];
    expect(nextOrderTransition(value)).toBe("confirmed");
    value.payments[0]!.status = "expired";
    expect(nextOrderTransition(value)).toBeNull();
    value.orderStatus = "processing";
    value.paymentStatus = "paid";
    expect(nextOrderTransition(value)).toBeNull();
    value.fulfillmentStatus = "delivered";
    expect(nextOrderTransition(value)).toBe("completed");
  });
  it("blocks cancellation for fulfilled items, active shipments and unresolved requests", () => {
    expect(canCancelOrder(order())).toBe(true);
    const value = order();
    value.items[0]!.fulfilledQuantity = 1;
    expect(canCancelOrder(value)).toBe(false);
    value.items[0]!.fulfilledQuantity = 0;
    value.shipments = [{ id, status: "delivered" }];
    expect(canCancelOrder(value)).toBe(false);
    value.shipments = [{ id, status: "cancelled" }];
    value.cancellations = [{ id, status: "requested" }];
    expect(canCancelOrder(value)).toBe(false);
    value.cancellations = [];
    value.orderStatus = "completed";
    expect(canCancelOrder(value)).toBe(false);
  });
});

describe("order command retries", () => {
  it("reuses the exact key and body after an uncertain network failure", async () => {
    const command = prepareOrderCommand(
      "http://localhost:4001/api/v1/admin/orders",
      "POST",
      create,
      id,
    );
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(detail), { status: 201 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    try {
      await expect(
        sendOrderCommand(command, orderDetailResponseSchema),
      ).rejects.toMatchObject({ uncertain: true });
      const result = await sendOrderCommand(command, orderDetailResponseSchema);
      expect(result.data.id).toBe(id);
      expect(fetchMock.mock.calls[0]).toEqual(fetchMock.mock.calls[1]);
      expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
        credentials: "include",
        headers: { "Idempotency-Key": id },
        body: JSON.stringify(create),
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("classifies stale versions as definitive conflicts and server failures as uncertain", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response("{}", { status: 409 }))
        .mockResolvedValueOnce(new Response("{}", { status: 500 })),
    );
    const command = prepareOrderCommand("/orders/id", "PATCH", {
      expectedVersion: 2,
      contactEmail: null,
    });
    try {
      await expect(
        sendOrderCommand(command, orderDetailResponseSchema),
      ).rejects.toMatchObject({ status: 409, uncertain: false });
      await expect(
        sendOrderCommand(command, orderDetailResponseSchema),
      ).rejects.toBeInstanceOf(OrderCommandError);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
