"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/track";

/** Sends a PAGE_VIEW on every client navigation (only with analytics consent). */
export function AnalyticsTracker() {
  const pathname = usePathname();
  useEffect(() => {
    track("PAGE_VIEW", { path: pathname });
  }, [pathname]);
  return null;
}

export function TrackProductView({ productId }: { productId: number }) {
  useEffect(() => {
    track("PRODUCT_VIEW", { productId });
  }, [productId]);
  return null;
}

export function TrackCheckoutStart() {
  useEffect(() => {
    track("CHECKOUT_START");
  }, []);
  return null;
}
