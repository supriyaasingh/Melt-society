import { Fraunces, DM_Sans, Caveat } from "next/font/google";

export const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  axes: ["SOFT", "WONK", "opsz"],
});
export const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
export const hand = Caveat({ subsets: ["latin"], variable: "--font-hand", display: "swap", weight: ["500", "700"] });
