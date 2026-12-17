export type CustomerProduct = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  expected_price: number | null;
  inventory_quantity: number;
  created_at: string;
  business_id: string;
};

export function priceLabel(value: number | null): string {
  return value === null ? "Price on request" : `₹${value.toLocaleString("en-IN")}`;
}

export function preferenceList(value: unknown): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const interests = (value as { interests?: unknown }).interests;
  return Array.isArray(interests) ? interests.filter((item): item is string => typeof item === "string") : [];
}
