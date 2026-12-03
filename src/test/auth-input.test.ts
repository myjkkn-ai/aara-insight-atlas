import { describe, expect, it } from "vitest";
import { normalizeAuthEmail } from "@/lib/auth-input";

describe("authentication email normalization", () => {
  it("trims whitespace and normalizes email casing before authentication", () => {
    expect(normalizeAuthEmail("  SUJEEVINIMOHANRAJ@GMAIL.COM  ")).toBe("sujeevinimohanraj@gmail.com");
  });
});