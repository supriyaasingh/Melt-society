import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyWebhookSignature } from "@/lib/razorpay";

/**
 * Razorpay webhook (configure in the Razorpay dashboard with RAZORPAY_WEBHOOK_SECRET).
 * Server-to-server, so no Origin check — authenticity comes from the HMAC signature.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 100_000) return NextResponse.json({ error: "Too large" }, { status: 413 });
  const sig = req.headers.get("x-razorpay-signature") || "";
  if (!verifyWebhookSignature(raw, sig)) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });

  let event: { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; error_description?: string } } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const entity = event.payload?.payment?.entity;
  if (!entity?.order_id) return NextResponse.json({ ok: true });
  const payment = await prisma.payment.findUnique({ where: { providerOrderId: entity.order_id }, include: { order: true } });
  if (!payment) return NextResponse.json({ ok: true });

  if (event.event === "payment.captured" || event.event === "order.paid") {
    if (entity.amount != null && entity.amount !== payment.amountPaise) {
      console.error("[webhook] amount mismatch for", payment.order.orderNumber);
      return NextResponse.json({ ok: true });
    }
    await prisma.$transaction([
      prisma.payment.update({ where: { id: payment.id }, data: { status: "PAID", providerPaymentId: entity.id ?? payment.providerPaymentId } }),
      prisma.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: "PAID", status: payment.order.status === "PENDING" ? "CONFIRMED" : payment.order.status },
      }),
    ]);
  } else if (event.event === "payment.failed" && payment.status !== "PAID") {
    await prisma.$transaction([
      prisma.payment.update({ where: { id: payment.id }, data: { status: "FAILED", failureReason: entity.error_description?.slice(0, 255) ?? "Payment failed" } }),
      prisma.order.update({ where: { id: payment.orderId }, data: { paymentStatus: "FAILED" } }),
    ]);
  }
  return NextResponse.json({ ok: true });
}
