"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/components/providers/CartProvider";
import { Field, useSubmit, zodFields } from "@/components/forms/Field";
import { checkoutSchema } from "@/lib/validation";
import { formatINR } from "@/lib/money";
import { api } from "@/lib/api-client";

type Method = "RAZORPAY" | "COD" | "MANUAL";
const LABELS: Record<Method, { t: string; d: string }> = {
  RAZORPAY: { t: "Pay online", d: "UPI, cards, netbanking & wallets via Razorpay (secure)." },
  COD: { t: "Cash on delivery", d: "Pay when your chocolates arrive." },
  MANUAL: { t: "Bank transfer / UPI (manual)", d: "We'll share payment details after you order." },
};

type RazorpayOpts = { keyId: string; orderId: string; amount: number; currency: string; name: string; email: string; contact: string };
type CheckoutRes = { orderNumber: string; confirmUrl: string; accessToken?: string; warning?: string; razorpay?: RazorpayOpts };

declare global {
  interface Window {
    Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void };
  }
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function CheckoutForm({ methods, states, manualInstructions }: { methods: Method[]; states: string[]; manualInstructions: string }) {
  const { cart, refresh } = useCart();
  const router = useRouter();
  const [method, setMethod] = useState<Method>(methods[0]);
  const { busy, error, fields, setFields, submit } = useSubmit<CheckoutRes>("/api/checkout");

  if (cart && cart.count === 0)
    return (
      <div className="card mt-10 p-8 text-center">
        <p className="font-display text-2xl">Your cart is empty.</p>
        <Link href="/shop" className="btn-cocoa mt-4">Explore the good stuff</Link>
      </div>
    );

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body = {
      name: fd.get("name"), email: fd.get("email"), phone: fd.get("phone"),
      addressLine1: fd.get("addressLine1"), addressLine2: fd.get("addressLine2"),
      city: fd.get("city"), state: fd.get("state"), pincode: fd.get("pincode"), notes: fd.get("notes"),
      paymentMethod: method, acceptTerms: fd.get("acceptTerms") === "on", marketingConsent: fd.get("marketingConsent") === "on",
    };
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      setFields(zodFields(parsed.error.issues));
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    const res = await submit(body);
    if (!res) return;
    await refresh();
    if (res.razorpay && res.accessToken) {
      const ok = await loadRazorpay();
      if (!ok || !window.Razorpay) return router.push(res.confirmUrl);
      const rp = res.razorpay;
      const token = res.accessToken;
      const inst = new window.Razorpay({
        key: rp.keyId, order_id: rp.orderId, amount: rp.amount, currency: rp.currency,
        name: "The Melt Society", description: `Order ${res.orderNumber}`,
        prefill: { name: rp.name, email: rp.email, contact: rp.contact },
        theme: { color: "#351A16" },
        handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try { await api("/api/payments/razorpay/verify", { body: { orderNumber: res.orderNumber, accessToken: token, ...r } }); } catch {}
          router.push(res.confirmUrl);
        },
        modal: { ondismiss: () => router.push(res.confirmUrl) },
      });
      inst.open();
      return;
    }
    router.push(res.confirmUrl);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-8">
        <section className="card space-y-4 p-6">
          <h2 className="text-2xl font-semibold">Your details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" name="name" autoComplete="name" error={fields.name} maxLength={80} required />
            <Field label="Phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" error={fields.phone} required />
          </div>
          <Field label="Email" name="email" type="email" autoComplete="email" error={fields.email} required hint="We'll send your order updates here." />
        </section>
        <section className="card space-y-4 p-6">
          <h2 className="text-2xl font-semibold">Delivery address</h2>
          <Field label="Address" name="addressLine1" autoComplete="address-line1" error={fields.addressLine1} maxLength={200} required />
          <Field label="Apartment, landmark (optional)" name="addressLine2" autoComplete="address-line2" error={fields.addressLine2} maxLength={200} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City" name="city" autoComplete="address-level2" error={fields.city} required />
            <Field as="select" label="State" name="state" autoComplete="address-level1" error={fields.state} defaultValue="">
              <option value="" disabled>Select…</option>
              {states.map((s) => <option key={s}>{s}</option>)}
            </Field>
            <Field label="PIN code" name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} error={fields.pincode} required />
          </div>
          <Field as="textarea" label="Order notes (optional)" name="notes" error={fields.notes} maxLength={500} placeholder="Gift message, delivery instructions…" />
        </section>
        <section className="card space-y-3 p-6">
          <h2 className="text-2xl font-semibold">Payment</h2>
          {methods.map((m) => (
            <label key={m} className={`flex cursor-pointer gap-3 rounded-2xl border-2 p-4 transition ${method === m ? "border-cocoa bg-cream" : "border-cocoa/10"}`}>
              <input type="radio" name="paymentMethod" value={m} checked={method === m} onChange={() => setMethod(m)} className="mt-1 accent-cocoa" />
              <span><span className="block font-semibold">{LABELS[m].t}</span><span className="text-sm text-cocoa/65">{LABELS[m].d}</span></span>
            </label>
          ))}
          {method === "MANUAL" && manualInstructions && <p className="whitespace-pre-line rounded-xl bg-berry/15 p-3 text-sm">{manualInstructions}</p>}
          <p className="text-xs text-cocoa/55">We never see or store your card details.</p>
        </section>
      </div>

      <aside className="card h-fit space-y-3 p-6 lg:sticky lg:top-24">
        <h2 className="text-2xl font-semibold">Order summary</h2>
        <ul className="space-y-2 text-sm">
          {cart?.items.filter((i) => i.quantity > 0).map((i) => (
            <li key={i.variantId} className="flex justify-between gap-3"><span>{i.quantity} × {i.name} <span className="text-cocoa/50">({i.variantName})</span></span><span>{formatINR(i.lineTotalPaise)}</span></li>
          ))}
        </ul>
        <div className="space-y-1 border-t border-cocoa/10 pt-3 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(cart?.subtotalPaise ?? 0)}</span></div>
          <div className="flex justify-between"><span>Shipping</span><span>{cart?.shippingPaise ? formatINR(cart.shippingPaise) : "Free"}</span></div>
          <div className="flex justify-between pt-2 text-xl font-bold"><span>Total</span><span>{formatINR(cart?.totalPaise ?? 0)}</span></div>
        </div>
        <label className="flex gap-2 text-sm">
          <input type="checkbox" name="acceptTerms" className="mt-1 accent-cocoa" aria-invalid={fields.acceptTerms ? true : undefined} />
          <span>I agree to the <Link href="/legal/terms" className="underline" target="_blank">terms</Link>, <Link href="/legal/refunds" className="underline" target="_blank">refund policy</Link> and <Link href="/legal/privacy" className="underline" target="_blank">privacy policy</Link>.</span>
        </label>
        {fields.acceptTerms && <p className="field-error">{fields.acceptTerms}</p>}
        <label className="flex gap-2 text-sm text-cocoa/75">
          <input type="checkbox" name="marketingConsent" className="mt-1 accent-cocoa" />
          <span>Send me launch news & offers (optional — unsubscribe anytime).</span>
        </label>
        {error && <p className="rounded-xl bg-berry-deep/10 p-3 text-sm font-semibold text-berry-deep" role="alert">{error}</p>}
        <button className="btn-cocoa w-full !py-4" disabled={busy}>{busy ? "Placing your order…" : method === "RAZORPAY" ? "Continue to payment" : "Place order"}</button>
      </aside>
    </form>
  );
}
