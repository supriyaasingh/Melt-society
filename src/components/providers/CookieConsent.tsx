"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CONSENT_KEY, clearAnalyticsIds, track } from "@/lib/track";

/** Cookie / analytics consent. Essential cookies (cart, admin session) only until the visitor opts in. */
export function CookieConsent() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(CONSENT_KEY);
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read browser-only storage after hydration
    if (!stored) setShow(true);
    const reopen = () => setShow(true);
    window.addEventListener("ms:open-consent", reopen);
    return () => window.removeEventListener("ms:open-consent", reopen);
  }, []);

  const choose = (v: "analytics" | "essential") => {
    try {
      localStorage.setItem(CONSENT_KEY, v);
    } catch {}
    if (v === "essential") clearAnalyticsIds();
    setShow(false);
    if (v === "analytics") track("PAGE_VIEW");
  };

  if (!show) return null;
  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie preferences"
      className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-xl rounded-3xl bg-espresso/95 p-5 text-cream shadow-melt ring-1 ring-cream/10 backdrop-blur sm:bottom-6"
    >
      <p className="font-display text-lg">A quick cookie moment 🍪</p>
      <p className="mt-1 text-sm text-cream/80">
        We use essential cookies to keep your cart working. With your OK, we also count anonymous visits (no names,
        emails or ad tracking) so we know which chocolates you love. See our{" "}
        <Link href="/legal/privacy" className="font-semibold text-berry underline underline-offset-2">
          privacy policy
        </Link>
        .
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn-pink !py-2.5" onClick={() => choose("analytics")}>
          Allow analytics
        </button>
        <button className="btn-ghost-light !py-2.5" onClick={() => choose("essential")}>
          Essential only
        </button>
      </div>
    </div>
  );
}

export function CookieSettingsLink({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event("ms:open-consent"))}>
      Cookie settings
    </button>
  );
}
