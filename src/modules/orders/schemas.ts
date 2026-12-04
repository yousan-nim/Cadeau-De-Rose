import { z } from "zod";

export const orderStatuses = [
  "draft",
  "pending_payment",
  "confirmed",
  "processing",
  "completed",
  "cancelled",
] as const;
export const paymentStatuses = [
  "unpaid",
  "pending",
  "authorized",
  "paid",
  "partially_refunded",
  "refunded",
  "failed",
  "expired",
] as const;
export const fulfillmentStatuses = [
  "unfulfilled",
  "preparing",
  "partially_shipped",
  "shipped",
  "delivered",
  "cancelled",
] as const;
export const sourceChannels = [
  "website",
  "line",
  "instagram",
  "tiktok",
  "shopee",
  "admin",
] as const;
const amount = z.number().int();
const nullableText = z.string().nullable();
const timestamp = z.iso.datetime({ offset: true });
const orderCore = z.object({
  id: z.uuid(),
  orderNumber: z.string(),
  orderStatus: z.enum(orderStatuses),
  paymentStatus: z.enum(paymentStatuses),
  fulfillmentStatus: z.enum(fulfillmentStatuses),
  contactEmail: nullableText,
  contactPhone: z.string(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  totalAmount: amount,
  paidAmount: amount,
  refundedAmount: amount,
  outstandingAmount: amount,
  version: z.number().int().positive(),
  createdAt: timestamp,
  updatedAt: timestamp,
  placedAt: timestamp.nullable().optional(),
  sourceChannel: z.string().optional(),
});
const summary = orderCore.extend({
  customerId: z.uuid().nullable(),
  customerName: nullableText,
  itemCount: z.number().int().nonnegative(),
});
export const ordersListSchema = z.object({
  data: z.array(summary),
  meta: z.object({
    pagination: z.object({
      page: z.number().int().positive(),
      pageSize: z.number().int().min(1).max(100),
      totalItems: z.number().int().nonnegative(),
      totalPages: z.number().int().nonnegative(),
    }),
  }),
  links: z.object({
    self: z.string(),
    next: nullableText,
    previous: nullableText,
  }),
});

export const orderAddressSchema = z
  .object({
    recipientName: z.string().trim().min(1).max(200),
    phone: z.string().trim().min(6).max(40),
    addressLine1: z.string().trim().min(1).max(500),
    addressLine2: nullableText.optional(),
    subdistrict: z.string().trim().min(1).max(160),
    district: z.string().trim().min(1).max(160),
    province: z.string().trim().min(1).max(160),
    postalCode: z.string().trim().min(1).max(20),
    countryCode: z.string().trim().length(2).default("TH"),
    companyName: nullableText.optional(),
    taxId: nullableText.optional(),
    branchNumber: nullableText.optional(),
    email: z.email().nullable().optional(),
  })
  .strict();
const addressResponse = z.object({
  addressType: z.string(),
  recipientName: z.string(),
  phone: z.string(),
  addressLine1: z.string(),
  addressLine2: nullableText.optional(),
  subdistrict: z.string(),
  district: z.string(),
  province: z.string(),
  postalCode: z.string(),
  countryCode: z.string(),
  companyName: nullableText.optional(),
  taxId: nullableText.optional(),
  branchNumber: nullableText.optional(),
  email: nullableText.optional(),
});
const item = z.object({
  id: z.uuid(),
  productId: z.uuid().nullable(),
  variantId: z.uuid().nullable(),
  productName: z.string(),
  variantName: nullableText,
  sku: z.string(),
  imageUrl: nullableText.optional(),
  unitPriceAmount: amount,
  quantity: z.number().int(),
  subtotalAmount: amount,
  discountAmount: amount,
  taxAmount: amount,
  totalAmount: amount,
  fulfillableQuantity: z.number().int(),
  fulfilledQuantity: z.number().int(),
  cancelledQuantity: z.number().int(),
  returnedQuantity: z.number().int(),
  refundedQuantity: z.number().int(),
  remainingToFulfill: z.number().int(),
});
export const orderNoteSchema = z.object({
  id: z.uuid(),
  body: z.string(),
  visibility: z.string(),
  isCustomerVisible: z.boolean(),
  authorId: nullableText,
  authorType: z.string(),
  createdAt: timestamp,
  updatedAt: timestamp.optional(),
});
const history = z.object({
  id: z.uuid(),
  statusType: z.string(),
  fromStatus: nullableText,
  toStatus: z.string(),
  note: nullableText,
  createdAt: timestamp,
});
const relatedEntry = z.object({
  type: z.string().optional(),
  transactionType: z.string().optional(),
  status: z.string().optional(),
  description: nullableText.optional(),
  reason: nullableText.optional(),
  quantity: z.number().int().optional(),
  amount: amount.optional(),
  createdAt: timestamp.optional(),
  occurredAt: timestamp.optional(),
});
const record = z.object({
  id: z.uuid(),
  status: z.string(),
  createdAt: timestamp.optional(),
  amount: amount.optional(),
  method: z.string().optional(),
  expiresAt: timestamp.nullable().optional(),
  trackingNumber: nullableText.optional(),
  carrierCode: nullableText.optional(),
  reasonDetail: nullableText.optional(),
  refundRequired: z.boolean().optional(),
  transactions: z.array(relatedEntry).optional(),
  items: z.array(relatedEntry).optional(),
  events: z.array(relatedEntry).optional(),
});
export const orderDetailSchema = orderCore.extend({
  locale: z.string(),
  customerNote: nullableText.optional(),
  subtotalAmount: amount,
  itemDiscountAmount: amount,
  orderDiscountAmount: amount,
  shippingAmount: amount,
  shippingDiscountAmount: amount,
  taxAmount: amount,
  expiresAt: timestamp.nullable(),
  items: z.array(item),
  addresses: z.array(addressResponse),
  notes: z.array(orderNoteSchema),
  statusHistory: z.array(history),
  payments: z.array(record),
  refunds: z.array(record),
  shipments: z.array(record),
  cancellations: z.array(record),
  discounts: z.array(
    z.object({
      id: z.uuid(),
      amount,
      nameSnapshot: z.string(),
      codeSnapshot: nullableText,
    }),
  ),
  taxes: z.array(
    z.object({
      id: z.uuid(),
      taxAmount: amount,
      taxName: z.string(),
      taxRate: z.union([z.number(), z.string()]),
      isInclusive: z.boolean(),
    }),
  ),
});
export const orderDetailResponseSchema = z.object({ data: orderDetailSchema });
const contacts = {
  contactPhone: z.string().trim().min(6).max(40),
  contactEmail: z.email().max(320).nullable().optional(),
};
export const createOrderSchema = z
  .object({
    ...contacts,
    warehouseId: z.uuid(),
    locale: z.enum(["th", "en", "th-TH", "en-US"]).default("th-TH"),
    shippingMethodId: z.uuid().optional(),
    items: z
      .array(
        z
          .object({
            variantId: z.uuid(),
            quantity: z.number().int().min(1).max(1000),
          })
          .strict(),
      )
      .min(1)
      .max(100),
    customerNote: z.string().trim().max(5000).nullable().optional(),
    shippingAddress: orderAddressSchema.optional(),
    billingAddress: orderAddressSchema.optional(),
  })
  .strict()
  .refine(
    (v) => new Set(v.items.map((i) => i.variantId)).size === v.items.length,
    "ห้ามเลือก SKU ซ้ำ",
  );
export const patchOrderSchema = z
  .object({
    expectedVersion: z.number().int().positive(),
    contactPhone: contacts.contactPhone.optional(),
    contactEmail: contacts.contactEmail,
    customerNote: z.string().trim().max(5000).nullable().optional(),
    shippingAddress: orderAddressSchema.optional(),
    billingAddress: orderAddressSchema.optional(),
  })
  .strict()
  .refine(
    (v) => Object.keys(v).some((key) => key !== "expectedVersion"),
    "กรุณาเลือกข้อมูลที่ต้องการแก้ไข",
  );
export const transitionOrderSchema = z
  .object({
    expectedVersion: z.number().int().positive(),
    toStatus: z.enum([
      "pending_payment",
      "confirmed",
      "processing",
      "completed",
    ]),
    reasonCode: z.string().trim().max(100).optional(),
    note: z.string().trim().max(2000).optional(),
  })
  .strict();
export const cancelOrderSchema = z
  .object({
    expectedVersion: z.number().int().positive(),
    reason: z.string().trim().min(1).max(1000),
    reasonCode: z.string().trim().min(1).max(100).optional(),
    releaseInventory: z.literal(true).default(true),
  })
  .strict();
export const addOrderNoteSchema = z
  .object({
    body: z.string().trim().min(1).max(5000),
    isCustomerVisible: z.boolean().default(false),
  })
  .strict();
export const cancellationResponseSchema = z.object({
  data: z.object({
    orderId: z.uuid(),
    orderStatus: z.literal("cancelled"),
    cancelledAt: timestamp,
    cancellationId: z.uuid(),
    refundRequired: z.boolean(),
    version: z.number().int().positive(),
  }),
});
export type OrderDetail = z.infer<typeof orderDetailSchema>;
export type OrderAddress = z.input<typeof orderAddressSchema>;
export type OrderSummary = z.infer<typeof summary>;
