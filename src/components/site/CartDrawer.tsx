"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { useCart } from "@/components/providers/CartProvider";
import { formatINR } from "@/lib/money";
import { ProductVisual } from "@/components/ui/ProductVisual";

export function CartDrawer() {
  const { cart, open, setOpen, update, loading } = useCart();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  const items = cart?.items ?? [];
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[65]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button aria-label="Close cart" className="absolute inset-0 bg-espresso/60 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-cocoa/10 px-6 py-5">
              <h2 className="text-2xl font-semibold">Your stash</h2>
              <button aria-label="Close cart" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-berry/25">
                <svg width="22" height="22" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M5 5l12 12M17 5 5 17" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                <p className="font-display text-2xl">Your cart is feeling a little empty.</p>
                <p className="text-cocoa/70">{cart?.ordersEnabled === false ? "Ordering opens at launch — pre-order your favourites now." : "Let's fix that."}</p>
                <Link href={cart?.ordersEnabled === false ? "/preorder" : "/shop"} className="btn-cocoa mt-2" onClick={() => setOpen(false)}>
                  {cart?.ordersEnabled === false ? "Join the pre-order list" : "Explore the good stuff"}
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                  {items.map((i) => (
                    <motion.li layout key={i.variantId} className="flex gap-4 rounded-2xl bg-white/70 p-3">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl" style={{ background: `${i.accentColor}33` }}>
                        <ProductVisual image={i.image} artVariant={i.artVariant} accentColor={i.accentColor} name={i.name} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <Link href={`/shop/${i.slug}`} onClick={() => setOpen(false)} className="font-semibold hover:underline">
                          {i.name}
                        </Link>
                        <p className="text-sm text-cocoa/60">{i.variantName}</p>
                        {i.issue && <p className="text-xs font-semibold text-berry-deep">{i.issue}</p>}
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center rounded-full border border-cocoa/15">
                            <button
                              aria-label={`Decrease ${i.name}`}
                              disabled={loading}
                              onClick={() => update(i.variantId, i.requestedQuantity - 1)}
                              className="px-3 py-1 text-lg"
                            >
                              −
                            </button>
                            <span className="w-6 text-center text-sm font-semibold">{i.quantity}</span>
                            <button
                              aria-label={`Increase ${i.name}`}
                              disabled={loading || !i.purchasable || i.quantity >= (cart?.maxQuantityPerItem ?? 10)}
                              onClick={() => update(i.variantId, i.requestedQuantity + 1)}
                              className="px-3 py-1 text-lg"
                            >
                              +
                            </button>
                          </div>
                          <span className="font-semibold">{formatINR(i.lineTotalPaise)}</span>
                        </div>
                      </div>
                      <button aria-label={`Remove ${i.name}`} onClick={() => update(i.variantId, 0)} className="self-start p-1 text-cocoa/40 hover:text-berry-deep">
                        ✕
                      </button>
                    </motion.li>
                  ))}
                </ul>
                <div className="space-y-2 border-t border-cocoa/10 bg-white/50 px-6 py-5">
                  <Row label="Subtotal" value={formatINR(cart!.subtotalPaise)} />
                  <Row label="Shipping" value={cart!.shippingPaise === 0 ? "Free" : formatINR(cart!.shippingPaise)} />
                  <Row label="Total" value={formatINR(cart!.totalPaise)} bold />
                  <Link
                    href="/checkout"
                    onClick={() => setOpen(false)}
                    className={`btn-cocoa mt-3 w-full ${cart!.count === 0 ? "pointer-events-none opacity-50" : ""}`}
                  >
                    Checkout →
                  </Link>
                  <Link href="/cart" onClick={() => setOpen(false)} className="block text-center text-sm font-semibold underline underline-offset-4">
                    View full cart
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "pt-1 text-lg font-bold" : "text-sm text-cocoa/80"}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
