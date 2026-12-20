import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge "proxy" (Next.js 16's name for middleware):
 *  1. Per-request nonce-based Content-Security-Policy.
 *  2. Optimistic admin gate: no session cookie → straight to /admin/login.
 *     (The real authorisation check happens server-side in every admin page and API route.)
 */
const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-ms_admin" : "ms_admin";

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = Boolean(req.cookies.get(SESSION_COOKIE)?.value);

  if (pathname.startsWith("/api/admin") && pathname !== "/api/admin/auth/login" && !hasSession) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== "production";
  const razorpay = Boolean(process.env.RAZORPAY_KEY_ID);
  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}${razorpay ? " https://checkout.razorpay.com" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `font-src 'self'`,
    `connect-src 'self'${razorpay ? " https://api.razorpay.com https://lumberjack.razorpay.com" : ""}${dev ? " ws:" : ""}`,
    `frame-src ${razorpay ? "https://api.razorpay.com https://checkout.razorpay.com" : "'none'"}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    dev ? "" : "upgrade-insecure-requests",
  ]
    .filter(Boolean)
    .join("; ");

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    res.headers.set("Cache-Control", "no-store");
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return res;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|images/|media/|icon.svg|favicon.ico|robots.txt|sitemap.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
