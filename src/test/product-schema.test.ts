import { describe, expect, it } from "vitest";
import { productDraftSchema, variantDraftSchema } from "@/lib/product-schema";

const validProduct = { name: "Silk Stole", category: "Apparel", sku: "STOLE-01", description: "", expectedPrice: "1499", inventoryQuantity: "0", availabilityStatus: "out_of_stock" as const, lowStockThreshold: "5", developmentStage: "Ready", targetCustomer: "", materials: "", features: "", researchObjective: "" };

describe("entrepreneur product validation", () => {
  it("accepts a product with zero opening inventory and an out-of-stock availability state", () => {
    expect(productDraftSchema.safeParse(validProduct).success).toBe(true);
  });

  it("rejects negative product inventory", () => {
    expect(productDraftSchema.safeParse({ ...validProduct, inventoryQuantity: "-1" }).success).toBe(false);
  });

  it("requires an availability state", () => {
    expect(productDraftSchema.safeParse({ ...validProduct, availabilityStatus: undefined }).success).toBe(false);
  });

  it("rejects a variation without a name", () => {
    expect(variantDraftSchema.safeParse({ name: "", sku: "RED-S", priceAdjustment: "0", inventoryQuantity: "10" }).success).toBe(false);
  });

  it("requires a product price for uploads", () => {
    expect(productDraftSchema.safeParse({ ...validProduct, expectedPrice: "" }).success).toBe(false);
  });
});
