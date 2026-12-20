import "server-only";
import { createHmac } from "node:crypto";
import { safeEqual } from "./crypto";

/**
 * Razorpay integration (server-side only).
 * - Orders are created server-side with the verified total.
 * - Payment success is ONLY trusted after HMAC signature verification
 *   (checkout callback) or a signed webhook. Nothing is simulated.
 * - No card data ever touches our servers — Razorpay Checkout handles it.
 */
export function razorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function razorpayKeyId(): string | null {
  return process.env.RAZORPAY_KEY_ID || null;
}

export async function createRazorpayOrder(amountPaise: number, receipt: string) {
  const id = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret) throw new Error("Razorpay is not configured");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
    },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Razorpay order creation failed (${res.status})`);
  const data = (await res.json()) as { id: string; amount: number; currency: string };
  return data;
}

export function paymentSignature(orderId: string, paymentId: string, secret: string): string {
  return createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
}

export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string, secret = process.env.RAZORPAY_KEY_SECRET): boolean {
  if (!secret || !signature) return false;
  return safeEqual(paymentSignature(orderId, paymentId, secret), signature);
}

export function verifyWebhookSignature(rawBody: string, signature: string, secret = process.env.RAZORPAY_WEBHOOK_SECRET): boolean {
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}
