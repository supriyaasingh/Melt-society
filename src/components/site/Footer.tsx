import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { DripEdge } from "@/components/ui/Drip";
import { CookieSettingsLink } from "@/components/providers/CookieConsent";
import type { PublicSettings } from "@/lib/settings";

export function Footer({ settings }: { settings: PublicSettings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="relative mt-24 bg-espresso text-cream">
      <DripEdge color="#FFF3E5" className="absolute -top-px left-0" />
      <div className="container-melt grid gap-10 pb-10 pt-28 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm font-display text-2xl italic text-cream/90">Life is short. Make it melt.</p>
          <p className="mt-2 text-sm text-cream/60">Four friends. Infinite cravings. Launching {settings.launchDateLabel || "soon"}.</p>
          {settings.instagramHandle && (
            <a
              href={`https://instagram.com/${settings.instagramHandle}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-berry hover:underline"
            >
              @{settings.instagramHandle} on Instagram ↗
            </a>
          )}
        </div>
        <div>
          <p className="eyebrow text-caramel">Explore</p>
          <ul className="mt-4 space-y-2 text-sm text-cream/80">
            <li><Link className="hover:text-berry" href="/shop">All chocolates</Link></li>
            <li><Link className="hover:text-berry" href="/preorder">Pre-order & waitlist</Link></li>
            <li><Link className="hover:text-berry" href="/about">Meet the Society</Link></li>
            <li><Link className="hover:text-berry" href="/contact">Contact & business enquiries</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-caramel">The fine print</p>
          <ul className="mt-4 space-y-2 text-sm text-cream/80">
            <li><Link className="hover:text-berry" href="/legal/privacy">Privacy policy</Link></li>
            <li><Link className="hover:text-berry" href="/legal/terms">Terms & conditions</Link></li>
            <li><Link className="hover:text-berry" href="/legal/refunds">Refunds & cancellations</Link></li>
            <li><Link className="hover:text-berry" href="/legal/shipping">Shipping & delivery</Link></li>
            <li><CookieSettingsLink className="hover:text-berry" /></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/10">
        <div className="container-melt flex flex-col justify-between gap-2 py-5 text-xs text-cream/50 sm:flex-row">
          <p>© {year} The Melt Society. All rights reserved.</p>
          <p>Made with an unreasonable amount of chocolate ♡</p>
        </div>
      </div>
    </footer>
  );
}
