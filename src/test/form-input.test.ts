import { describe, expect, it } from "vitest";
import { formatIndianPhoneInput, formatUppercaseForTyping, normalizeUppercaseText } from "@/lib/form-input";

describe("registration text formatting", () => {
  it("uppercases names and collapses accidental spaces while typing", () => {
    expect(formatUppercaseForTyping("  priya   collections ")).toBe("PRIYA COLLECTIONS ");
  });

  it("trims a normal text value when the entrepreneur leaves the field", () => {
    expect(normalizeUppercaseText("  kumarapalayam  ")).toBe("KUMARAPALAYAM");
  });

  it("keeps Indian phone entries numeric while retaining the country prefix", () => {
    expect(formatIndianPhoneInput("+91 987-654-3210abc")).toBe("+919876543210");
  });
});