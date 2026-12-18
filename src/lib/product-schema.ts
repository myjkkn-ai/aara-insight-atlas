import { z } from "zod";

const money = z.string().trim().min(1, "Enter a product price.").refine((value) => Number.isFinite(Number(value)) && Number(value) >= 0, "Enter a valid non-negative amount.");
const quantity = z.string().trim().regex(/^\d+$/, "Enter a whole number of units.");

export const productDraftSchema = z.object({
  name: z.string().trim().min(2, "Enter a product name.").max(140),
  category: z.string().trim().min(2, "Enter a category.").max(80),
  sku: z.string().trim().max(80),
  description: z.string().trim().max(2000),
  expectedPrice: money,
  inventoryQuantity: quantity,
  availabilityStatus: z.enum(["in_stock", "out_of_stock"]),
  lowStockThreshold: quantity,
  developmentStage: z.string().trim().max(80),
  targetCustomer: z.string().trim().max(200),
  materials: z.string().trim().max(500),
  features: z.string().trim().max(500),
  researchObjective: z.string().trim().max(500),
});

export const variantDraftSchema = z.object({
  name: z.string().trim().min(1, "Enter a variation name.").max(100),
  sku: z.string().trim().max(80),
  priceAdjustment: z.string().trim().refine((value) => value === "" || Number.isFinite(Number(value)), "Enter a valid price adjustment."),
  inventoryQuantity: quantity,
});

export type ProductDraftValues = z.infer<typeof productDraftSchema>;
export type VariantDraftValues = z.infer<typeof variantDraftSchema>;
