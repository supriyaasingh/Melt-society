import { describe, expect, it, beforeAll } from "vitest";
import { createHmac } from "node:crypto";
import { csvCell, toCsv } from "@/lib/csv";
import { paymentSignature, verifyPaymentSignature, verifyWebhookSignature } from "@/lib/razorpay";
import { sniffImageType } from "@/lib/image-sniff";
import { can } from "@/lib/permissions";

beforeAll(() => {
  process.env.APP_SECRET = "x".repeat(64);
});

describe("CSV export", () => {
  it("neutralises spreadsheet formula injection", () => {
    expect(csvCell("=HYPERLINK(\"http://evil\")")).toBe(`"'=HYPERLINK(""http://evil"")"`);
    expect(csvCell("+91 98765")).toBe(`"'+91 98765"`);
    expect(csvCell("@SUM(A1)")).toBe(`"'@SUM(A1)"`);
    expect(toCsv([["a", 'b"c'], [null, 1]])).toBe(`"a","b""c"\r\n"","1"`);
  });
});

describe("Razorpay signatures", () => {
  it("verifies genuine and rejects forged payment signatures", () => {
    const sig = paymentSignature("order_1", "pay_1", "secret");
    expect(verifyPaymentSignature("order_1", "pay_1", sig, "secret")).toBe(true);
    expect(verifyPaymentSignature("order_1", "pay_2", sig, "secret")).toBe(false);
    expect(verifyPaymentSignature("order_1", "pay_1", "deadbeef", "secret")).toBe(false);
    expect(verifyPaymentSignature("order_1", "pay_1", sig, undefined)).toBe(false);
  });
  it("verifies webhook bodies", () => {
    const body = JSON.stringify({ event: "payment.captured" });
    const sig = createHmac("sha256", "wh").update(body).digest("hex");
    expect(verifyWebhookSignature(body, sig, "wh")).toBe(true);
    expect(verifyWebhookSignature(body + " ", sig, "wh")).toBe(false);
  });
});

describe("upload sniffing", () => {
  it("detects real image types from magic bytes only", () => {
    expect(sniffImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("jpeg");
    expect(sniffImageType(Buffer.from("89504e470d0a1a0a0000000000", "hex"))).toBe("png");
    expect(sniffImageType(Buffer.from("RIFF\0\0\0\0WEBPVP8 "))).toBe("webp");
    expect(sniffImageType(Buffer.from("<svg onload=alert(1)>"))).toBe(null);
    expect(sniffImageType(Buffer.from("<html><script>x</script>"))).toBe(null);
  });
});

describe("RBAC", () => {
  it("restricts sensitive permissions", () => {
    expect(can("STAFF", "manageProducts")).toBe(false);
    expect(can("STAFF", "updateOrders")).toBe(true);
    expect(can("MANAGER", "viewFounderPrivate")).toBe(false);
    expect(can("MANAGER", "manageSettings")).toBe(false);
    expect(can("OWNER", "viewFounderPrivate")).toBe(true);
    expect(can(null, "viewDashboard")).toBe(false);
  });
});
