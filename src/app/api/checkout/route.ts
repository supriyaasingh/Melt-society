import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { findCart } from "@/lib/cart";
import { createOrderFromCart } from "@/lib/orders";
import { createRazorpayOrder, razorpayKeyId } from "@/lib/razorpay";
import { assertSameOrigin, enforceRateLimit, HttpError, readJson, route } from "@/lib/request";
import { checkoutSchema } from "@/lib/validation";
import { recordServerEvent } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  await enforceRateLimit(req, "checkout", 10, 600);
  const input = await readJson(req, checkoutSchema, 8000);
  const cart = await findCart();
  if (!cart) throw new HttpError(409, "Your cart is empty");

  const { order, accessToken } = await createOrderFromCart(cart.id, input);
  await recordServerEvent(req, "ORDER_COMPLETE", "/checkout");

  const confirmUrl = `/order/${order.orderNumber}?t=${encodeURIComponent(accessToken)}`;

  if (order.paymentMethod === "RAZORPAY") {
    try {
      const rp = await createRazorpayOrder(order.totalPaise, order.orderNumber);
      await prisma.payment.update({ where: { id: order.payments[0].id }, data: { providerOrderId: rp.id } });
      return NextResponse.json({
        orderNumber: order.orderNumber,
        confirmUrl,
        accessToken,
        razorpay: { keyId: razorpayKeyId(), orderId: rp.id, amount: order.totalPaise, currency: "INR", name: order.customerName, email: order.customerEmail, contact: order.customerPhone },
      });
    } catch (e) {
      console.error("[checkout] razorpay order failed", e);
      await prisma.payment.update({ where: { id: order.payments[0].id }, data: { status: "FAILED", failureReason: "Gateway order creation failed" } });
      return NextResponse.json({
        orderNumber: order.orderNumber,
        confirmUrl,
        warning: "We saved your order but couldn't reach the payment gateway. We'll contact you to complete payment.",
      });
    }
  }
  return NextResponse.json({ orderNumber: order.orderNumber, confirmUrl });
});
