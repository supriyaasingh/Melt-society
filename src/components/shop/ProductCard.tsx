"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { PublicProduct } from "@/lib/catalogue";
import { formatINR } from "@/lib/money";
import { AvailabilityBadge } from "@/components/ui/Availability";
import { ProductVisual } from "@/components/ui/ProductVisual";
import { QuickView } from "./QuickView";

export function ProductCard({ product, ordersEnabled, index = 0 }: { product: PublicProduct; ordersEnabled: boolean; index?: number }) {
  const [quick, setQuick] = useState(false);
  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.6, delay: (index % 3) * 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="group relative flex flex-col overflow-hidden rounded-[28px] bg-white/70 shadow-card ring-1 ring-cocoa/5 transition-shadow hover:shadow-melt"
      >
        <Link href={`/shop/${product.slug}`} className="relative block aspect-square overflow-hidden" aria-label={product.name}>
          <div
            className="absolute inset-0 transition-transform duration-700 group-hover:scale-105"
            style={{ background: `radial-gradient(circle at 50% 40%, ${product.accentColor}55, ${product.accentColor}15 60%, transparent)` }}
          />
          <div className="absolute inset-6 transition-transform duration-700 group-hover:-rotate-3 group-hover:scale-[1.06]">
            <ProductVisual image={product.image} artVariant={product.artVariant} accentColor={product.accentColor} name={product.name} />
          </div>
          <AvailabilityBadge value={product.availability} className="absolute left-4 top-4" />
        </Link>
        <div className="flex flex-1 flex-col p-5">
          <p className="eyebrow text-caramel-dark">{product.category.name}</p>
          <h3 className="mt-1 text-xl font-semibold leading-tight">
            <Link href={`/shop/${product.slug}`} className="hover:underline">
              {product.name}
            </Link>
          </h3>
          <p className="mt-2 line-clamp-2 text-sm text-cocoa/70">{product.shortDescription}</p>
          {product.variants.length > 0 && (
            <div className="mt-3 flex items-center gap-1.5" aria-label={`${product.variants.length} flavours`}>
              {product.variants.slice(0, 6).map((v) => (
                <span key={v.id} title={v.name} className="h-4 w-4 rounded-full ring-2 ring-white" style={{ background: v.swatchColor }} />
              ))}
              <span className="ml-1 text-xs text-cocoa/60">
                {product.variants.length} flavour{product.variants.length > 1 ? "s" : ""}
              </span>
            </div>
          )}
          <div className="mt-auto flex items-end justify-between gap-2 pt-4">
            <p className="font-display text-xl font-semibold">
              {product.fromPricePaise != null && product.variants.some((v) => v.pricePaise !== product.fromPricePaise) && (
                <span className="mr-1 text-xs font-normal text-cocoa/60">from</span>
              )}
              {formatINR(product.fromPricePaise)}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setQuick(true)} className="rounded-full border-2 border-cocoa/15 px-3 py-2 text-xs font-semibold transition hover:border-cocoa">
                Quick view
              </button>
              <Link href={`/shop/${product.slug}`} className="rounded-full bg-cocoa px-3 py-2 text-xs font-semibold text-cream transition hover:bg-cocoa-400">
                Details
              </Link>
            </div>
          </div>
        </div>
      </motion.article>
      <AnimatePresence>{quick && <QuickView product={product} ordersEnabled={ordersEnabled} onClose={() => setQuick(false)} />}</AnimatePresence>
    </>
  );
}
