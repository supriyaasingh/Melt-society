import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { display, sans, hand } from "./fonts";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "The Melt Society — Life is short. Make it melt.", template: "%s · The Melt Society" },
  description:
    "Hot chocolate bombs, chocolate coffee bombs and dark chocolate creations by four friends with one chocolate obsession. Launching 2027 — join the waitlist.",
  openGraph: {
    title: "The Melt Society — Warning: May Cause Serious Cravings.",
    description: "Four friends. One chocolate obsession. Launching 2027.",
    type: "website",
    siteName: "The Melt Society",
    images: ["/images/og.jpg"],
  },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#351A16", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading the per-request CSP nonce (set in proxy.ts) renders every page dynamically,
  // so Next.js can attach the nonce to its scripts and settings are always fresh.
  await headers();
  return (
    <html lang="en-IN" className={`${display.variable} ${sans.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
