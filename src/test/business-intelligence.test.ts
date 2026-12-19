import { describe, expect, it } from "vitest";
import { buildEvidenceInsights, parseBusinessIntelligence } from "@/lib/business-intelligence";

describe("business intelligence evidence", () => {
  it("flags a low-stock product with the actual inventory and threshold", () => {
    const data = parseBusinessIntelligence({ periodDays: 30, totals: {}, products: [{ id: "p1", name: "Clay vase", category: "Home", inventoryQuantity: 2, lowStockThreshold: 5, availabilityStatus: "in_stock", listingStatus: "published", unitsSold: 0, revenue: 0, productViews: 0, currentCartUnits: 0 }], categories: [], dailySales: [], salesHistory: {} });
    expect(buildEvidenceInsights(data)[0]).toMatchObject({ title: "Protect available stock", evidence: "2 units available; threshold 5." });
  });

  it("does not turn product views into sales", () => {
    const data = parseBusinessIntelligence({ periodDays: 30, totals: {}, products: [{ id: "p2", name: "Crochet bag", category: "Lifestyle", inventoryQuantity: 10, lowStockThreshold: 2, availabilityStatus: "in_stock", listingStatus: "published", unitsSold: 0, revenue: 0, productViews: 7, currentCartUnits: 0 }], categories: [], dailySales: [], salesHistory: {} });
    expect(buildEvidenceInsights(data)[0]).toMatchObject({ title: "Investigate attention without purchases", evidence: "7 recorded product-detail views; 0 units sold." });
  });

  it("keeps recorded revenue and estimated net result as separate figures", () => {
    const data = parseBusinessIntelligence({ periodDays: 30, totals: { revenue: 2500, expenses: 700, estimatedNetProfit: 1800 }, products: [], categories: [], dailySales: [], salesHistory: {} });
    expect(data.totals).toMatchObject({ revenue: 2500, expenses: 700, estimatedNetProfit: 1800 });
  });
});