import { describe, expect, it } from "vitest";
import { accountHomePath } from "@/lib/account-routing";

describe("account home navigation", () => {
  it("sends a new entrepreneur to business setup", () => {
    expect(accountHomePath("entrepreneur", false)).toBe("/entrepreneur/register");
  });

  it("sends an entrepreneur with a business to the entrepreneur dashboard", () => {
    expect(accountHomePath("entrepreneur", true)).toBe("/entrepreneur/shop");
  });

  it("sends a customer to the customer discovery home", () => {
    expect(accountHomePath("customer", false)).toBe("/customer/home");
  });

  it("keeps a business owner in the entrepreneur workspace even when a profile role is unavailable", () => {
    expect(accountHomePath(null, true)).toBe("/entrepreneur/shop");
  });
});