import { describe, expect, it } from "vitest";
import { employeeSchema, shopSchema } from "@/lib/shop-schema";

const validShop = {
  name: "Priya Collections",
  category: "Fashion and Clothing" as const,
  customCategory: "",
  description: "A considered collection of fashion and clothing for everyday occasions.",
  location: "Madurai",
  address: "14 East Masi Street, Madurai",
  pincode: "625001",
  district: "Madurai",
  state: "Tamil Nadu",
  email: "hello@priyacollections.in",
  phone: "+91 9876543210",
  alternativePhone: "",
  instagram: "@priyacollections",
  social: "",
};

describe("AARA INSIGHTS shop registration validation", () => {
  it("accepts a six-digit Indian pincode and +91 shop phone number", () => {
    expect(shopSchema.safeParse(validShop).success).toBe(true);
  });

  it("rejects a pincode that is not six digits", () => {
    expect(shopSchema.safeParse({ ...validShop, pincode: "62501" }).success).toBe(false);
  });

  it("rejects an invalid Indian employee phone number", () => {
    expect(employeeSchema.safeParse({ name: "Rani", designation: "Sales Staff", phone: "12345", email: "" }).success).toBe(false);
  });
});