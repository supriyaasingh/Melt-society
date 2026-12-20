/** Pure helpers for first-party analytics (unit-tested). */
export type Device = "MOBILE" | "TABLET" | "DESKTOP" | "OTHER";

export function classifyDevice(ua: string | null | undefined): Device {
  if (!ua) return "OTHER";
  const s = ua.toLowerCase();
  if (/bot|crawler|spider|headless|lighthouse|preview/.test(s)) return "OTHER";
  if (/ipad|tablet|(android(?!.*mobile))|kindle|silk/.test(s)) return "TABLET";
  if (/mobi|iphone|ipod|android.*mobile|windows phone/.test(s)) return "MOBILE";
  if (/windows|macintosh|linux|cros/.test(s)) return "DESKTOP";
  return "OTHER";
}

export function isBot(ua: string | null | undefined): boolean {
  return !ua || /bot|crawler|spider|headless|lighthouse|slurp|preview/i.test(ua);
}

/** Map a referrer / utm_source to a coarse traffic source. Only the source name is stored, never the full URL. */
export function classifySource(referrer: string | undefined, utmSource: string | undefined, ownHost?: string): string {
  const utm = utmSource?.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
  if (utm) return utm;
  if (!referrer) return "direct";
  let host = "";
  try {
    host = new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "direct";
  }
  if (ownHost && host === ownHost.replace(/^www\./, "")) return "internal";
  if (/instagram\.com$/.test(host)) return "instagram";
  if (/(^|\.)google\./.test(host)) return "google";
  if (/whatsapp|wa\.me/.test(host)) return "whatsapp";
  if (/facebook\.com$|fb\.com$|^l\.facebook/.test(host)) return "facebook";
  if (/(^|\.)(t\.co|twitter\.com|x\.com)$/.test(host)) return "x";
  if (/youtube\.com$|youtu\.be$/.test(host)) return "youtube";
  if (/linkedin\.com$|lnkd\.in$/.test(host)) return "linkedin";
  if (/bing\.com$|duckduckgo\.com$|yahoo\./.test(host)) return "search";
  return "other";
}
