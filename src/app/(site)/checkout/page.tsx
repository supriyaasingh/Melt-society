import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { availablePaymentMethods } from "@/lib/orders";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { TrackCheckoutStart } from "@/components/providers/Analytics";
import { INDIAN_STATES } from "@/lib/validation";
import Link from "next/link";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [settings, methods] = await Promise.all([getSettings(), availablePaymentMethods()]);
  return (
    <div className="container-melt py-12">
      <TrackCheckoutStart />
      <h1 className="text-5xl font-semibold">Checkout</h1>
      <p className="mt-2 text-cocoa/70">Guest checkout — no account needed.</p>
      {!settings.ordersEnabled ? (
        <div className="card mt-10 p-8 text-center">
          <p className="font-display text-3xl">We&apos;re not taking orders just yet.</p>
          <p className="mt-2 text-cocoa/70">Our kitchen opens in {settings.launchDateLabel || "2027"}. Register your interest and you&apos;ll be first to know.</p>
          <Link href="/preorder" className="btn-pink mt-6">Join the pre-order list ♡</Link>
        </div>
      ) : methods.length === 0 ? (
        <div className="card mt-10 p-8 text-center">
          <p className="font-display text-2xl">Payments are being set up.</p>
          <p className="mt-2 text-cocoa/70">Please check back shortly or <Link href="/contact" className="underline">contact us</Link>.</p>
        </div>
      ) : (
        <CheckoutForm methods={methods} states={[...INDIAN_STATES]} manualInstructions={settings.manualPaymentInstructions} />
      )}
    </div>
  );
}
