"use client";

import Link from "next/link";
import { useCart } from "@/components/providers/CartProvider";
import { formatINR } from "@/lib/money";
import { ProductVisual } from "@/components/ui/ProductVisual";
import { MeltLoader } from "@/components/ui/MeltLoader";

export function CartPageClient() {
  const { cart, update, loading } = useCart();
  if (!cart) return <div className="py-20"><MeltLoader label="Fetching your stash…" /></div>;
  if (cart.items.length === 0)
    return (
      <div className="py-16 text-center">
        <p className="font-display text-3xl">Nothing here yet.</p>
        <Link href={cart.ordersEnabled ? "/shop" : "/preorder"} className="btn-cocoa mt-6">{cart.ordersEnabled ? "Explore the good stuff" : "Join the pre-order list"}</Link>
      </div>
    );
  const remaining = cart.freeShippingThresholdPaise ? cart.freeShippingThresholdPaise - cart.subtotalPaise : 0;
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
      <ul className="space-y-4">
        {cart.items.map((i) => (
          <li key={i.variantId} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
            <div className="h-28 w-28 shrink-0 overflow-hidden rounded-2xl" style={{ background: `${i.accentColor}33` }}>
              <ProductVisual image={i.image} artVariant={i.artVariant} accentColor={i.accentColor} name={i.name} />
            </div>
            <div className="flex-1">
              <Link href={`/shop/${i.slug}`} className="text-lg font-semibold hover:underline">{i.name}</Link>
              <p className="text-sm text-cocoa/60">{i.variantName} · {formatINR(i.unitPricePaise)} each</p>
              {i.issue && <p className="text-sm font-semibold text-berry-deep">{i.issue}</p>}
            </div>
            <div className="flex items-center gap-4">
              <label className="sr-only" htmlFor={`q-${i.variantId}`}>Quantity for {i.name}</label>
              <select id={`q-${i.variantId}`} disabled={loading || !i.purchasable} value={i.quantity} onChange={(e) => update(i.variantId, Number(e.target.value))} className="input !w-24 !rounded-full !py-2">
                {Array.from({ length: cart.maxQuantityPerItem }, (_, n) => n + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <p className="w-24 text-right font-semibold">{formatINR(i.lineTotalPaise)}</p>
              <button onClick={() => update(i.variantId, 0)} className="text-sm font-semibold text-berry-deep hover:underline">Remove</button>
            </div>
          </li>
        ))}
      </ul>
      <aside className="card h-fit space-y-3 p-6">
        <h2 className="text-2xl font-semibold">Summary</h2>
        <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatINR(cart.subtotalPaise)}</span></div>
        <div className="flex justify-between text-sm"><span>Shipping</span><span>{cart.shippingPaise === 0 ? "Free" : formatINR(cart.shippingPaise)}</span></div>
        {remaining > 0 && <p className="rounded-xl bg-berry/20 px-3 py-2 text-xs">Add {formatINR(remaining)} more for free shipping ✨</p>}
        <div className="flex justify-between border-t border-cocoa/10 pt-3 text-xl font-bold"><span>Total</span><span>{formatINR(cart.totalPaise)}</span></div>
        <Link href="/checkout" className={`btn-cocoa w-full ${cart.count === 0 ? "pointer-events-none opacity-50" : ""}`}>Checkout →</Link>
        <p className="text-center text-xs text-cocoa/50">Prices and stock are re-checked securely at checkout.</p>
      </aside>
    </div>
  );
}
