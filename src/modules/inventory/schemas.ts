import { z } from "zod";

const quantities = {
  quantityOnHand: z.number().int().nullable(),
  quantityReserved: z.number().int().nullable(),
  quantityAvailable: z.number().int().nullable(),
};
export const inventoryItemSchema = z.object({
  id: z.uuid(),
  variantId: z.uuid(),
  productId: z.uuid(),
  sku: z.string(),
  locationId: z.uuid(),
  locationName: z.string(),
  ...quantities,
  trackInventory: z.boolean(),
  allowBackorder: z.boolean(),
  lowStockThreshold: z.number().int(),
  isLowStock: z.boolean(),
  updatedAt: z.iso.datetime({ offset: true }),
});
export const movementTypes = [
  "receive",
  "adjustment",
  "reservation",
  "release",
  "sale",
  "return",
] as const;
const movementSchema = z.object({
  id: z.uuid(),
  variantId: z.uuid(),
  locationId: z.uuid(),
  type: z.enum(movementTypes),
  quantityDelta: z.number().int(),
  reason: z.string(),
  reference: z.string().nullable(),
  createdBy: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  idempotencyKey: z.string().nullable(),
});
const pagination = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1).max(100),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});
const links = z.object({
  self: z.string(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
});
export const inventoryListSchema = z.object({
  data: z.array(inventoryItemSchema),
  meta: z.object({ pagination }),
  links,
});
export const movementListSchema = z.object({
  data: z.array(movementSchema),
  meta: z.object({ pagination }),
  links,
});
export const adjustmentSchema = z
  .object({
    locationId: z.uuid(),
    quantityDelta: z
      .number()
      .int()
      .min(-2147483648)
      .max(2147483647)
      .refine((v) => v !== 0, "จำนวนต้องไม่เป็น 0"),
    reason: z.string().trim().min(1, "กรุณาระบุเหตุผล").max(500),
    reference: z.string().trim().max(500).nullable(),
  })
  .strict();
export const adjustmentResponseSchema = z.object({
  data: z.object({
    movement: movementSchema,
    inventory: z.object({
      id: z.uuid(),
      variantId: z.uuid(),
      locationId: z.uuid(),
      ...quantities,
      trackInventory: z.boolean(),
      isLowStock: z.boolean(),
    }),
  }),
});
export type InventoryItem = z.infer<typeof inventoryItemSchema>;
export type InventoryList = z.infer<typeof inventoryListSchema>;
export type MovementList = z.infer<typeof movementListSchema>;
export type Adjustment = z.infer<typeof adjustmentSchema>;
