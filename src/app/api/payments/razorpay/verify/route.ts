import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { findOrderForCustomer } from "@/lib/orders";
import { assertSameOrigin, enforceRateLimit, HttpError, readJson, route } from "@/lib/request";

const schema = z.object({
  orderNumber: z.string().max(20),
  accessToken: z.string().max(100),
  razorpay_order_id: z.string().max(64),
  razorpay_payment_id: z.string().max(64),
  razorpay_signature: z.string().max(128),
});

/** Called by the browser after Razorpay Checkout succeeds. Trusts nothing until the HMAC signature verifies. */
export const POST = route(async (req) => {
  assertSameOrigin(req);
  await enforceRateLimit(req, "rp-verify", 20, 600);
  const body = await readJson(req, schema, 2000);
  const order = await findOrderForCustomer(body.orderNumber, body.accessToken);
  if (!order) throw new HttpError(404, "Order not found");
  const payment = await prisma.payment.findFirst({ where: { orderId: order.id, providerOrderId: body.razorpay_order_id } });
  if (!payment) throw new HttpError(400, "Payment does not match this order");
  if (!verifyPaymentSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
    await prisma.payment.update({ where: { id: payment.id }, data: { status: "FAILED", failureReason: "Signature verification failed" } });
    throw new HttpError(400, "Payment verification failed");
  }
  await prisma.$transaction([
    prisma.payment.update({ where: { id: payment.id }, data: { status: "PAID", providerPaymentId: body.razorpay_payment_id } }),
    prisma.order.update({ where: { id: order.id }, data: { paymentStatus: "PAID", status: order.status === "PENDING" ? "CONFIRMED" : order.status } }),
  ]);
  return NextResponse.json({ ok: true });
});
