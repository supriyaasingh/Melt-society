import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { CartDrawer } from "@/components/site/CartDrawer";
import { CartProvider } from "@/components/providers/CartProvider";
import { AnalyticsTracker } from "@/components/providers/Analytics";
import { CookieConsent } from "@/components/providers/CookieConsent";
import { getSettings, publicSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = publicSettings(await getSettings());
  return (
    <CartProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-cocoa focus:px-4 focus:py-2 focus:text-cream">
        Skip to content
      </a>
      <Header announcement={settings.announcement} />
      <main id="main">{children}</main>
      <Footer settings={settings} />
      <CartDrawer />
      <CookieConsent />
      <AnalyticsTracker />
    </CartProvider>
  );
}
