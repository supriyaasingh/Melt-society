import type { Metadata } from "next";
import { getPreorderableProducts } from "@/lib/catalogue";
import { getSettings } from "@/lib/settings";
import { PreorderForm } from "@/components/shop/PreorderForm";
import { Particles } from "@/components/ui/Particles";

export const metadata: Metadata = { title: "Pre-order & waitlist", description: "Join The Melt Society launch waitlist and tell us which chocolates you're craving." };

export default async function PreorderPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  const [{ product }, products, settings] = await Promise.all([searchParams, getPreorderableProducts(), getSettings()]);
  const preselect = Number(product) || undefined;
  return (
    <>
      <section className="relative overflow-hidden bg-cocoa py-16 text-cream sm:py-24">
        <div className="grain absolute inset-0 opacity-50" aria-hidden="true" />
        <Particles tone="dark" />
        <div className="container-melt relative text-center">
          <span className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest ${settings.preordersOpen ? "bg-emerald-400/20 text-emerald-200" : "bg-cream/10 text-cream/70"}`}>
            <span className={`h-2 w-2 rounded-full ${settings.preordersOpen ? "animate-pulse bg-emerald-300" : "bg-cream/50"}`} />
            Pre-orders {settings.preordersOpen ? "open" : "closed"}
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-5xl font-semibold leading-[1.02] sm:text-7xl">
            Launching {settings.launchDateLabel || "2027"}. <span className="font-hand text-berry">Get in early.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-cream/75">Join the waitlist, pick the chocolates you&apos;re dreaming about, and we&apos;ll reach out first when pre-orders go live. <strong className="text-cream">No payment is taken today.</strong></p>
        </div>
      </section>
      <div className="container-melt max-w-3xl py-12">
        {settings.preordersOpen ? (
          <PreorderForm products={products} preselect={preselect} />
        ) : (
          <div className="card p-8 text-center">
            <p className="font-display text-3xl">Registrations are paused.</p>
            <p className="mt-2 text-cocoa/70">We&apos;re getting the next batch ready. Follow us{settings.instagramHandle ? ` on Instagram @${settings.instagramHandle}` : ""} for the next opening.</p>
          </div>
        )}
      </div>
    </>
  );
}
