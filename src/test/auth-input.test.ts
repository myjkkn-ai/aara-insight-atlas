import { describe, expect, it } from "vitest";
import { authenticationErrorMessage, normalizeAuthEmail } from "@/lib/auth-input";

describe("authentication email normalization", () => {
  it("trims whitespace and normalizes email casing before authentication", () => {
    expect(normalizeAuthEmail("  SUJEEVINIMOHANRAJ@GMAIL.COM  ")).toBe("sujeevinimohanraj@gmail.com");
  });
});

describe("authentication feedback", () => {
  it("guides an existing account to sign in or reset its password", () => {
    expect(authenticationErrorMessage("signup", "User already registered")).toContain("Sign in instead");
  });

  it("guides an invalid login toward password recovery", () => {
    expect(authenticationErrorMessage("signin", "Invalid login credentials")).toContain("Forgot password");
  });

  it("explains when password recovery needs a deliverable email address", () => {
    expect(authenticationErrorMessage("reset", "This email address is not allowed.")).toContain("can receive messages");
  });
});