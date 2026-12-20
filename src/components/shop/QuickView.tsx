"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import type { PublicProduct } from "@/lib/catalogue";
import { ProductVisual } from "@/components/ui/ProductVisual";
import { AddToCart } from "./AddToCart";

export function QuickView({ product, ordersEnabled, onClose }: { product: PublicProduct; ordersEnabled: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <motion.div className="fixed inset-0 z-[66] grid place-items-end sm:place-items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button aria-label="Close quick view" className="absolute inset-0 bg-espresso/70 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`${product.name} quick view`}
        initial={{ y: 60, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: "spring", damping: 26, stiffness: 280 }}
        className="relative grid max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-[32px] bg-cream sm:grid-cols-2 sm:rounded-[32px]"
      >
        <button ref={closeRef} onClick={onClose} aria-label="Close" className="absolute right-4 top-4 z-10 rounded-full bg-white/80 p-2 shadow">
          <svg width="20" height="20" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M5 5l10 10M15 5 5 15" strokeLinecap="round" />
          </svg>
        </button>
        <div className="aspect-square p-8 sm:aspect-auto" style={{ background: `radial-gradient(circle, ${product.accentColor}55, ${product.accentColor}10)` }}>
          <ProductVisual image={product.image} artVariant={product.artVariant} accentColor={product.accentColor} name={product.name} />
        </div>
        <div className="p-6 sm:p-8">
          <p className="eyebrow text-caramel-dark">{product.category.name}</p>
          <h2 className="mt-1 text-3xl font-semibold">{product.name}</h2>
          <p className="mt-3 text-cocoa/75">{product.shortDescription}</p>
          <div className="mt-5">
            <AddToCart product={product} ordersEnabled={ordersEnabled} compact onAdded={onClose} />
          </div>
          <Link href={`/shop/${product.slug}`} className="mt-5 inline-block text-sm font-semibold underline underline-offset-4">
            Full details, ingredients & allergens →
          </Link>
        </div>
      </motion.div>
    </motion.div>
  );
}
