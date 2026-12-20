import { describe, expect, it } from "vitest";
import { checkoutSchema, phoneSchema, preorderSchema, passwordSchema, productInputSchema, emailSchema } from "@/lib/validation";

const base = {
  name: "Asha Rao", email: "ASHA@Example.com ", phone: "98765 43210", addressLine1: "12 Cocoa Lane", city: "Mumbai",
  state: "Maharashtra", pincode: "400001", paymentMethod: "COD", acceptTerms: true,
};

describe("validation", () => {
  it("normalises Indian phone numbers", () => {
    expect(phoneSchema.parse("+91 98765-43210")).toBe("+919876543210");
    expect(phoneSchema.parse("09876543210")).toBe("+919876543210");
    expect(phoneSchema.safeParse("12345").success).toBe(false);
    expect(phoneSchema.safeParse("5876543210").success).toBe(false);
  });
  it("accepts a valid checkout and lowercases email", () => {
    const r = checkoutSchema.parse(base);
    expect(r.email).toBe("asha@example.com");
  });
  it("rejects bad pincode, unknown state, missing terms, unknown payment method", () => {
    expect(checkoutSchema.safeParse({ ...base, pincode: "012345" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, state: "Atlantis" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, acceptTerms: false }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, paymentMethod: "FREE" }).success).toBe(false);
  });
  it("rejects names with markup and control characters", () => {
    expect(checkoutSchema.safeParse({ ...base, name: "<script>alert(1)</script>" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, addressLine1: "abc\u0000def" }).success).toBe(false);
  });
  it("ignores client-supplied price fields (not in schema)", () => {
    const r = checkoutSchema.parse({ ...base, totalPaise: 1 }) as Record<string, unknown>;
    expect(r.totalPaise).toBeUndefined();
  });
  it("honeypot must be empty", () => {
    const ok = { name: "Asha", email: "a@b.co", phone: "9876543210", acceptPrivacy: true };
    expect(preorderSchema.safeParse(ok).success).toBe(true);
    expect(preorderSchema.safeParse({ ...ok, website: "spam" }).success).toBe(false);
  });
  it("enforces strong admin passwords", () => {
    expect(passwordSchema.safeParse("short").success).toBe(false);
    expect(passwordSchema.safeParse("alllowercase123").success).toBe(false);
    expect(passwordSchema.safeParse("Good-Password-2027").success).toBe(true);
  });
  it("rejects invalid emails", () => {
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
  });
  it("product input requires valid slug, colour and at least one variant", () => {
    const p = {
      name: "X Bomb", slug: "Bad Slug!", categoryId: 1, shortDescription: "Short one", description: "Long description here", pricePaise: 100,
      status: "ACTIVE", isFeatured: false, isDemo: false, artVariant: "bomb", accentColor: "pink", sortOrder: 0, ingredients: [], allergens: [], variants: [],
    };
    const r = productInputSchema.safeParse(p);
    expect(r.success).toBe(false);
    const paths = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["slug", "accentColor", "variants"]));
  });
});
