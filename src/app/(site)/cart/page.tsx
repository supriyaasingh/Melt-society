import type { Metadata } from "next";
import { CartPageClient } from "@/components/shop/CartPageClient";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="container-melt py-12">
      <h1 className="text-5xl font-semibold">Your stash</h1>
      <CartPageClient />
    </div>
  );
}
