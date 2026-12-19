export type IntelligenceProduct = {
  id: string;
  name: string;
  category: string;
  currentPrice: number | null;
  inventoryQuantity: number;
  lowStockThreshold: number;
  availabilityStatus: string;
  listingStatus: string;
  unitsSold: number;
  revenue: number;
  expenses: number;
  estimatedNetProfit: number;
  productViews: number;
  currentCartUnits: number;
};

export type BusinessIntelligence = {
  periodDays: number;
  generatedAt: string;
  totals: { unitsSold: number; revenue: number; productsSold: number; orderCount: number; customerCount: number; repeatCustomerCount: number; pendingOrders: number; completedOrders: number; expenses: number; estimatedNetProfit: number; productViews: number; shopVisits: number };
  products: IntelligenceProduct[];
  categories: { category: string; unitsSold: number; revenue: number; productViews: number }[];
  dailySales: { date: string; unitsSold: number; revenue: number }[];
  salesHistory: { unitsSold: number; revenue: number };
};

export type EvidenceInsight = { title: string; detail: string; evidence: string; priority: "high" | "medium" | "info" };

const asRecord = (value: unknown): Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const asNumber = (value: unknown): number => typeof value === "number" && Number.isFinite(value) ? value : 0;
const asString = (value: unknown): string => typeof value === "string" ? value : "";
const asArray = (value: unknown): unknown[] => Array.isArray(value) ? value : [];

export function parseBusinessIntelligence(value: unknown): BusinessIntelligence {
  const source = asRecord(value);
  const totals = asRecord(source["totals"]);
  const salesHistory = asRecord(source["salesHistory"]);

  return {
    periodDays: asNumber(source["periodDays"]) || 30,
    generatedAt: asString(source["generatedAt"]),
    totals: {
      unitsSold: asNumber(totals["unitsSold"]), revenue: asNumber(totals["revenue"]), productsSold: asNumber(totals["productsSold"]),
      orderCount: asNumber(totals["orderCount"]), customerCount: asNumber(totals["customerCount"]), repeatCustomerCount: asNumber(totals["repeatCustomerCount"]),
      pendingOrders: asNumber(totals["pendingOrders"]), completedOrders: asNumber(totals["completedOrders"]), expenses: asNumber(totals["expenses"]),
      estimatedNetProfit: asNumber(totals["estimatedNetProfit"]), productViews: asNumber(totals["productViews"]), shopVisits: asNumber(totals["shopVisits"]),
    },
    products: asArray(source["products"]).map((value) => {
      const product = asRecord(value);
      const price = product["currentPrice"];
      return {
        id: asString(product["id"]), name: asString(product["name"]), category: asString(product["category"]),
        currentPrice: typeof price === "number" && Number.isFinite(price) ? price : null,
        inventoryQuantity: asNumber(product["inventoryQuantity"]), lowStockThreshold: asNumber(product["lowStockThreshold"]),
        availabilityStatus: asString(product["availabilityStatus"]), listingStatus: asString(product["listingStatus"]),
        unitsSold: asNumber(product["unitsSold"]), revenue: asNumber(product["revenue"]), expenses: asNumber(product["expenses"]), estimatedNetProfit: asNumber(product["estimatedNetProfit"]), productViews: asNumber(product["productViews"]),
        currentCartUnits: asNumber(product["currentCartUnits"]),
      };
    }),
    categories: asArray(source["categories"]).map((value) => {
      const category = asRecord(value);
      return { category: asString(category["category"]), unitsSold: asNumber(category["unitsSold"]), revenue: asNumber(category["revenue"]), productViews: asNumber(category["productViews"]) };
    }),
    dailySales: asArray(source["dailySales"]).map((value) => {
      const day = asRecord(value);
      return { date: asString(day["date"]), unitsSold: asNumber(day["unitsSold"]), revenue: asNumber(day["revenue"]) };
    }),
    salesHistory: { unitsSold: asNumber(salesHistory["unitsSold"]), revenue: asNumber(salesHistory["revenue"]) },
  };
}

export function buildEvidenceInsights(data: BusinessIntelligence): EvidenceInsight[] {
  const insights: EvidenceInsight[] = [];
  const lowStock = data.products.filter((product) => product.availabilityStatus === "in_stock" && product.inventoryQuantity <= product.lowStockThreshold);
  const highAttention = data.products.filter((product) => product.productViews >= 5 && product.unitsSold === 0);
  const bestSeller = [...data.products].sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)[0];

  if (lowStock[0]) insights.push({ title: "Protect available stock", detail: `${lowStock[0].name} is at or below its stock threshold.`, evidence: `${lowStock[0].inventoryQuantity} units available; threshold ${lowStock[0].lowStockThreshold}.`, priority: "high" });
  if (highAttention[0]) insights.push({ title: "Investigate attention without purchases", detail: `${highAttention[0].name} is being viewed but has no recorded purchase in this period.`, evidence: `${highAttention[0].productViews} recorded product-detail views; 0 units sold.`, priority: "medium" });
  if (bestSeller && bestSeller.unitsSold > 0) insights.push({ title: "Support your strongest seller", detail: `${bestSeller.name} leads the current period.`, evidence: `${bestSeller.unitsSold} units sold and ₹${bestSeller.revenue.toLocaleString("en-IN")} in recorded order revenue.`, priority: "info" });
  if (!insights.length) insights.push({ title: "Insufficient activity for recommendations", detail: "More orders, product views, or stock movements are needed before AARA can make evidence-based recommendations.", evidence: "No qualifying sales, attention, or stock signals were recorded for this period.", priority: "info" });
  return insights;
}