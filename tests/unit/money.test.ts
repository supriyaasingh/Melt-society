import { describe, expect, it } from "vitest";
import { formatINR, paiseToRupees, rupeesToPaise, shippingFor } from "@/lib/money";

describe("money", () => {
  it("formats INR from paise", () => {
    expect(formatINR(19900)).toBe("₹199");
    expect(formatINR(19950)).toBe("₹199.50");
    expect(formatINR(null)).toBe("Price at launch");
  });
  it("converts without float drift", () => {
    expect(rupeesToPaise(199.99)).toBe(19999);
    expect(paiseToRupees(19900)).toBe("199");
  });
  it("applies shipping rules", () => {
    expect(shippingFor(0, 4900, null)).toBe(0);
    expect(shippingFor(10000, 4900, null)).toBe(4900);
    expect(shippingFor(100000, 4900, 99900)).toBe(0);
    expect(shippingFor(50000, 4900, 99900)).toBe(4900);
  });
});
