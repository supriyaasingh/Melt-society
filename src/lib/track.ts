"use client";
/**
 * Privacy-conscious first-party analytics (browser side).
 * Nothing is sent unless the visitor chose "Allow analytics" in the cookie banner.
 * IDs are random UUIDs — no names, emails, IPs or fingerprinting.
 */
export type TrackType = "PAGE_VIEW" | "PRODUCT_VIEW" | "ADD_TO_CART" | "CHECKOUT_START";
export const CONSENT_KEY = "ms_consent";

export function analyticsAllowed(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === "analytics";
  } catch {
    return false;
  }
}

function id(store: Storage, key: string) {
  let v = store.getItem(key);
  if (!v) {
    v = crypto.randomUUID();
    store.setItem(key, v);
  }
  return v;
}

function sessionId() {
  const now = Date.now();
  const last = Number(sessionStorage.getItem("ms_s_t") || 0);
  if (now - last > 30 * 60 * 1000) sessionStorage.removeItem("ms_s");
  sessionStorage.setItem("ms_s_t", String(now));
  return id(sessionStorage, "ms_s");
}

export function track(type: TrackType, extra: { productId?: number; path?: string } = {}) {
  if (typeof window === "undefined" || !analyticsAllowed()) return;
  try {
    const params = new URLSearchParams(location.search);
    const body = {
      type,
      sessionId: sessionId(),
      visitorId: id(localStorage, "ms_v"),
      path: (extra.path ?? location.pathname).slice(0, 255),
      productId: extra.productId,
      referrer: document.referrer ? document.referrer.slice(0, 500) : undefined,
      utmSource: params.get("utm_source")?.slice(0, 60) || undefined,
    };
    fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* analytics must never break the site */
  }
}

export function clearAnalyticsIds() {
  try {
    localStorage.removeItem("ms_v");
    sessionStorage.removeItem("ms_s");
    sessionStorage.removeItem("ms_s_t");
  } catch {}
}
