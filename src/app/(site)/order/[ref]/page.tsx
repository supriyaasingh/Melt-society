import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findOrderForCustomer } from "@/lib/orders";
import { formatINR } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Order confirmation", robots: { index: false } };

const PAY: Record<string, string> = {
  PENDING: "Awaiting payment",
  AUTHORIZED: "Payment authorised",
  PAID: "Paid ✓",
  FAILED: "Payment failed — we'll contact you",
  REFUNDED: "Refunded",
};

export default async function OrderPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ ref }, { t }] = await Promise.all([params, searchParams]);
  const order = await findOrderForCustomer(ref, t ?? "");
  if (!order) notFound();
  const settings = await getSettings();
  return (
    <div className="container-melt max-w-3xl py-14">
      <div className="text-center">
        <p className="text-6xl" aria-hidden="true">🍫</p>
        <h1 className="mt-4 text-5xl font-semibold">Order received!</h1>
        <p className="mt-3 text-cocoa/75">Thank you, {order.customerName.split(" ")[0]}. Your order number is <strong>{order.orderNumber}</strong>. Bookmark this page to check its status.</p>
      </div>
      <div className="card mt-10 space-y-4 p-6">
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div><p className="text-cocoa/55">Order status</p><p className="font-semibold">{order.status.charAt(0) + order.status.slice(1).toLowerCase()}</p></div>
          <div><p className="text-cocoa/55">Payment</p><p className="font-semibold">{order.paymentMethod === "COD" ? "Cash on delivery" : PAY[order.paymentStatus]}</p></div>
          <div><p className="text-cocoa/55">Placed on</p><p className="font-semibold">{order.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" })}</p></div>
        </div>
        <ul className="divide-y divide-cocoa/10 border-t border-cocoa/10 text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between py-2"><span>{i.quantity} × {i.productName} ({i.variantName})</span><span>{formatINR(i.lineTotalPaise)}</span></li>
          ))}
        </ul>
        <div className="space-y-1 border-t border-cocoa/10 pt-3 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(order.subtotalPaise)}</span></div>
          <div className="flex justify-between"><span>Shipping</span><span>{order.shippingPaise ? formatINR(order.shippingPaise) : "Free"}</span></div>
          <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{formatINR(order.totalPaise)}</span></div>
        </div>
        <div className="border-t border-cocoa/10 pt-3 text-sm">
          <p className="text-cocoa/55">Delivering to</p>
          <p>{order.addressLine1}{order.addressLine2 ? `, ${order.addressLine2}` : ""}, {order.city}, {order.state} {order.pincode}</p>
        </div>
        {order.paymentMethod === "MANUAL" && order.paymentStatus !== "PAID" && settings.manualPaymentInstructions && (
          <div className="rounded-2xl bg-berry/20 p-4 text-sm"><p className="font-semibold">How to pay</p><p className="whitespace-pre-line">{settings.manualPaymentInstructions}</p><p className="mt-1">Please mention <strong>{order.orderNumber}</strong> as the reference.</p></div>
        )}
      </div>
      <div className="mt-8 text-center"><Link href="/shop" className="btn-ghost">Keep browsing</Link></div>
    </div>
  );
}
