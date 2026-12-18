import { describe, expect, it } from "vitest";
import { productDraftSchema, variantDraftSchema } from "@/lib/product-schema";

describe("entrepreneur product validation", () => {
  it("accepts a product with zero opening inventory and a low-stock threshold", () => {
    expect(productDraftSchema.safeParse({ name: "Silk Stole", category: "Apparel", sku: "STOLE-01", description: "", expectedPrice: "1499", inventoryQuantity: "0", lowStockThreshold: "5", developmentStage: "Ready", targetCustomer: "", materials: "", features: "", researchObjective: "" }).success).toBe(true);
  });

  it("rejects negative product inventory", () => {
    expect(productDraftSchema.safeParse({ name: "Silk Stole", category: "Apparel", sku: "", description: "", expectedPrice: "1499", inventoryQuantity: "-1", lowStockThreshold: "5", developmentStage: "Ready", targetCustomer: "", materials: "", features: "", researchObjective: "" }).success).toBe(false);
  });

  it("rejects a variation without a name", () => {
    expect(variantDraftSchema.safeParse({ name: "", sku: "RED-S", priceAdjustment: "0", inventoryQuantity: "10" }).success).toBe(false);
  });
  it("requires a product price for uploads", () => {
    expect(productDraftSchema.safeParse({ name: "Silk Stole", category: "Apparel", sku: "", description: "", expectedPrice: "", inventoryQuantity: "4", lowStockThreshold: "1", developmentStage: "Ready", targetCustomer: "", materials: "", features: "", researchObjective: "" }).success).toBe(false);
  });

});