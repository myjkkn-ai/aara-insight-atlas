import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/report-export";

describe("business report export", () => {
  it("keeps commas and quotes inside one CSV field", () => {
    expect(toCsv([{ product: "Handmade, \"special\" vase", revenue: 1250 }])).toBe('product,revenue\n"Handmade, ""special"" vase","1250"');
  });
});