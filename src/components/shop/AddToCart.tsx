"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { useCart } from "@/components/providers/CartProvider";
import { formatINR } from "@/lib/money";
import type { PublicProduct } from "@/lib/catalogue";
import { AvailabilityBadge } from "@/components/ui/Availability";

/** Interactive flavour picker + quantity + add to cart. */
export function AddToCart({
  product,
  ordersEnabled,
  compact = false,
  onAdded,
}: {
  product: Pick<PublicProduct, "id" | "name" | "variants" | "slug">;
  ordersEnabled: boolean;
  compact?: boolean;
  onAdded?: () => void;
}) {
  const firstBuyable = product.variants.find((v) => v.availability === "in_stock" || v.availability === "low_stock");
  const [variantId, setVariantId] = useState<number | undefined>((firstBuyable ?? product.variants[0])?.id);
  const [qty, setQty] = useState(1);
  const { add, loading, setOpen } = useCart();
  const variant = product.variants.find((v) => v.id === variantId);
  const buyable = ordersEnabled && variant && (variant.availability === "in_stock" || variant.availability === "low_stock");

  return (
    <div className="space-y-4">
      {product.variants.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">
            Flavour: <span className="font-normal text-cocoa/70">{variant?.name}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => {
              const active = v.id === variantId;
              return (
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  type="button"
                  key={v.id}
                  aria-pressed={active}
                  onClick={() => setVariantId(v.id)}
                  className={`flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-sm transition ${
                    active ? "border-cocoa bg-cocoa text-cream" : "border-cocoa/15 bg-white/70 hover:border-cocoa/40"
                  } ${v.availability === "out_of_stock" ? "opacity-60" : ""}`}
                >
                  <span className="h-4 w-4 rounded-full ring-2 ring-white/70" style={{ background: v.swatchColor }} aria-hidden="true" />
                  {v.name}
                  {v.availability === "out_of_stock" && <span className="text-[10px] uppercase">· sold out</span>}
                </motion.button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="flex items-center gap-3">
        <p className="font-display text-3xl font-semibold">{formatINR(variant?.pricePaise ?? null)}</p>
        {variant && <AvailabilityBadge value={variant.availability} />}
      </div>

      {buyable ? (
        <div className={`flex ${compact ? "flex-col" : "flex-col sm:flex-row"} gap-3`}>
          <div className="flex items-center justify-between rounded-full border-2 border-cocoa/15 bg-white/70">
            <button type="button" aria-label="Decrease quantity" className="px-4 py-2.5 text-xl" onClick={() => setQty((q) => Math.max(1, q - 1))}>
              −
            </button>
            <span className="w-8 text-center font-semibold" aria-live="polite" aria-label={`Quantity ${qty}`}>
              {qty}
            </span>
            <button type="button" aria-label="Increase quantity" className="px-4 py-2.5 text-xl" onClick={() => setQty((q) => Math.min(10, q + 1))}>
              +
            </button>
          </div>
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            disabled={loading}
            className="btn-cocoa flex-1 !py-3.5"
            onClick={async () => {
              if (!variantId) return;
              if (await add(variantId, qty, product.id)) {
                onAdded?.();
                setOpen(true);
              }
            }}
          >
            {loading ? "Adding…" : "Add to cart"}
          </motion.button>
        </div>
      ) : (
        <div className="rounded-2xl bg-berry/20 p-4 text-sm">
          <p className="font-semibold">
            {!ordersEnabled || variant?.availability === "coming_soon"
              ? "We're launching in 2027 — this one isn't on sale yet."
              : "This flavour is sold out right now."}
          </p>
          <Link href={`/preorder?product=${product.id}`} className="btn-pink mt-3 !py-2.5">
            Register interest ♡
          </Link>
        </div>
      )}
    </div>
  );
}
