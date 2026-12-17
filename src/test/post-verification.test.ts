import { describe, expect, it } from "vitest";
import { postVerificationPath } from "@/lib/post-verification";

describe("post-verification navigation", () => {
  it("sends a newly verified entrepreneur to business setup", () => {
    expect(postVerificationPath("entrepreneur", false)).toBe("/entrepreneur/register");
  });

  it("sends an entrepreneur with a business to the entrepreneur dashboard", () => {
    expect(postVerificationPath("entrepreneur", true)).toBe("/entrepreneur/shop");
  });

  it("sends a newly verified customer to the customer discovery home", () => {
    expect(postVerificationPath("customer", false)).toBe("/customer/home");
  });
});