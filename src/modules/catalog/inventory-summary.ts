import { z } from "zod";

export const inventorySummarySchema = z.object({
  quantityOnHand: z.number().int().nullable(),
  quantityReserved: z.number().int().nullable(),
  quantityAvailable: z.number().int().nullable(),
  trackedItemCount: z.number().int().nonnegative(),
  untrackedItemCount: z.number().int().nonnegative(),
});

export type InventorySummary = z.infer<typeof inventorySummarySchema>;
