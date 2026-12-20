# Security & privacy

This document describes what the code does. It is **not** a legal compliance statement.
Have the privacy policy and terms reviewed by a qualified professional before launch. The draft legal pages say this too.

## What we protect, and from whom

| Asset | Threats considered |
|---|---|
| Customer data (names, phones, emails, addresses, orders) | Unauthorised admin access, IDOR on order pages, SQL injection, data leaks in errors or logs |
| Founder private contact details | Leakage to public pages, bundles, or lower-privilege admins |
| Admin accounts | Credential stuffing, brute force, session theft, CSRF, privilege escalation |
| Money and stock | Tampered prices, fake "paid" callbacks, overselling, buying unavailable items |
| The site itself | XSS, malicious uploads, path traversal, clickjacking, secret leakage, form spam |

## Controls

**Authentication and sessions**
- Passwords: bcrypt with cost 12, minimum 12 characters. No default or hardcoded admin. `admin:create` prints a one-time password.
- Login errors are generic. Unknown emails still run a bcrypt comparison, so response timing doesn't reveal which accounts exist.
- Lockout: 5 failed logins lock the account for 15 minutes. Login, forms and APIs are also rate-limited per IP hash (DB-backed, atomic).
- Sessions:
  - Each session is a random 256-bit token. The DB stores only its HMAC.
  - The cookie is `__Host-` prefixed in production, `HttpOnly`, `Secure` and `SameSite=Strict`.
  - Lifetime: 12-hour absolute, 2-hour idle.
  - Changing a password revokes all other sessions.

**Authorisation**
- `src/proxy.ts` keeps anonymous users out of every `/admin` page and `/api/admin` route. Each handler then checks a specific permission (`requireAdmin("manageSettings")` and so on), so one missed check in the proxy does not expose data.
- Founder phone and private email are never selected for public pages. Among admins, only OWNER can read them.
- Customer order pages need the reference **and** a random access token (only its hash is stored, compared in constant time). A wrong token returns 404.

**Input and output**
- Every API body is validated with zod. Bodies have size limits, and unknown fields are dropped.
- Prisma parameterises every query; there is no string-built SQL. The single raw statement (the rate limiter) uses tagged-template parameters.
- React escapes all output; there is no `dangerouslySetInnerHTML` with user data.
- CSV export neutralises spreadsheet formulas (`=`, `+`, `-`, `@`).
- Uploads:
  - Magic-byte sniffing allows only JPEG, PNG and WebP, up to 5 MB.
  - sharp re-encodes each file to WebP, which strips EXIF and GPS data and any appended payload.
  - Files get random names and are stored outside `public/`, then served with a `sandbox` CSP and `nosniff`.

**Browser hardening**
- Nonce-based Content-Security-Policy with `strict-dynamic` and no `unsafe-inline` scripts. Razorpay hosts are added only when Razorpay is configured.
- Other headers:
  - `X-Frame-Options: DENY` and `frame-ancestors 'none'`;
  - `nosniff`;
  - a strict Referrer-Policy and Permissions-Policy;
  - HSTS in production;
  - the `X-Powered-By` header is removed.
- CSRF: state-changing requests must carry an `Origin` matching `SITE_URL`, and session cookies are `SameSite=Strict`.
- Admin pages are `noindex` and `Cache-Control: no-store`.

**Payments**
- The site never sees card data: Razorpay Checkout collects it on Razorpay's side.
- An order is marked paid only after the server verifies Razorpay's HMAC signature (client callback) or the webhook signature, and checks that the amount matches.
- There is no simulated success path. Without keys, online payment is simply unavailable.
- COD and manual payment are off by default; only OWNER can enable them.

**Secrets**
- Secrets live only in environment variables; `.env` is gitignored. `.env.example` contains placeholders only.
- The security suite scans the client JS bundles for secrets and founder data.
- Database: the app connects as `melt_app` (SELECT/INSERT/UPDATE/DELETE only). Migrations use a separate `melt_migrate` account.

**Audit**
- Admin logins, failed logins, and changes to settings, products, orders, founders and team are written to `audit_logs`. Viewable by OWNER.

## Privacy

- **Data minimisation:** checkout asks only for what delivery needs. Analytics stores no IPs: rate limits and audit use a keyed hash.
- **Consent-based analytics:** nothing is tracked until the visitor accepts the cookie banner. "Essential only" means no visitor or session IDs.
- **Marketing consent** is a separate, unticked checkbox and is stored per order and pre-order.
- **Customer data is admin-only.** STAFF see orders and pre-orders. Exports are limited to OWNER and MANAGER.
- **India's DPDP Act 2023:**
  - The draft privacy policy is structured around notice, purpose, rights and a grievance officer, but it has **placeholders** and has **not** been legally reviewed.
  - Retention periods and the grievance officer still need to be decided (see `docs/CHECKLIST.md`).
  - We do not claim compliance.

## Test results (latest run: 20 December 2026, production build)

- **Unit tests (Vitest):** 20/20 pass. They cover money formatting, validation, analytics classification, HMAC/constant-time helpers, CSV injection and image sniffing.
- **Security suite (`tests/security/run.mjs`):** 19/19 pass:
  - security headers and CSP nonces
  - anonymous admin redirect and 401s
  - forged session cookie rejected
  - cookie flags
  - STAFF/MANAGER privilege escalation blocked
  - founder phone never in public HTML or bundles, or in MANAGER responses
  - no stack traces
  - no secrets in client bundles
  - cross-origin POST blocked
  - SQL injection payloads stored as inert data
  - stored XSS escaped in admin
  - tampered prices ignored and stock enforced
  - forged Razorpay callback and webhook rejected
  - malicious and oversized uploads rejected
  - media path traversal blocked
  - lockout with generic errors
  - form rate limiting
- **End-to-end (`tests/e2e/run.mjs`, Playwright):** 21/21 pass. The run covers:
  - shopping → COD order → confirmation;
  - pre-order;
  - contact;
  - review moderation;
  - admin flows;
  - 6 device sizes;
  - mobile performance on slow 4G with 4× CPU slowdown: LCP ≈ 1.0 s, CLS 0, about 580 KB transferred;
  - zero console or CSP errors.
- **Dependencies:** `npm audit` reports 0 known vulnerabilities.

## Recommended before or soon after launch

- **Two-factor authentication for admins.** Not built yet. Until it exists, use long unique passwords from a password manager.
- **WAF and bot protection:** put the site behind a CDN that provides them (e.g. Cloudflare). If you do, set `TRUST_PROXY=true` so per-IP rate limits use the real client IP.
- **Error monitoring:** add a service. Make sure it scrubs customer PII.
- **Account hygiene:** review the admin team and audit log regularly, and remove access when someone leaves.
