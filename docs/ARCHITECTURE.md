# Architecture

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router, Turbopack) | One codebase for pages and API, server components keep secrets server-side |
| UI | React 19, Tailwind CSS 3, Framer Motion 12 | Brand design tokens, fast animation with `prefers-reduced-motion` support |
| Validation | zod 4 | One schema used both client-side (instant errors) and server-side (the real check) |
| Data | Prisma 7 + `@prisma/adapter-mariadb`, MySQL 8 | Typed, parameterised queries and versioned migrations |
| Images | sharp | Re-encodes every upload to WebP (strips metadata and payloads) |
| Auth | Own DB sessions + bcrypt | No third-party auth service and no credentials to configure |
| Tests | Vitest (unit), Playwright (e2e) and a black-box security suite | See `tests/` |

## Layout

```
prisma/
  schema.prisma        all 22 tables (snake_case in MySQL), enums, indexes
  migrations/          versioned SQL migrations
  seed.ts              base content: categories, placeholder products, founders, settings
  seed-demo.ts         LOCAL ONLY demo prices/stock (refuses in production)
scripts/
  create-admin.ts      create or reset an admin (password printed once, never stored)
  db-users.sql         least-privilege MySQL accounts
  backup.sh            encrypted, rotated mysqldump
src/
  proxy.ts             (Next 16's "middleware") nonce CSP, admin gate, no-store headers
  app/
    (site)/            public pages: home, shop, product, cart, checkout, order, preorder, about, contact, legal
    admin/             login + (dash)/ dashboard pages, all server-rendered behind requireAdminPage()
    api/               public API (cart, checkout, payments, preorders, contact, reviews, analytics)
    api/admin/         admin API, every handler starts with requireAdmin(permission)
    media/[name]/      serves uploaded images from UPLOAD_DIR with a sandbox CSP
  components/          art/ (SVG chocolate art), site/, shop/, home/, admin/, ui/, forms/, providers/
  content/legal.tsx    DRAFT legal pages with [TO BE ADDED] placeholders
  lib/                 server logic (each file is `server-only` unless it's a pure helper)
tests/
  unit/  security/  e2e/
```

## Key decisions

- **Money is integer paise** everywhere (`pricePaise`, `totalPaise`). This avoids floating-point errors.
  `formatINR` in `lib/money.ts` handles display.
- **Prices can be "not set".** `Product.pricePaise` is nullable. A product with no price shows "Price at launch" and **cannot be bought**: the checkout refuses it on the server.
  This enforces "don't invent prices".
- **Demo data is flagged.**
  - `Product.isDemo` marks every seeded placeholder. The admin overview shows a warning banner until no demo products remain.
  - Analytics only ever contains real tracked events; there is no fake data generator.
- **Settings live in the DB.** The `site_settings` table holds key/JSON values: pre-orders open, ordering enabled, COD/manual payment, shipping fee, contact details and so on.
  The OWNER edits them in `/admin/settings`. `lib/settings.ts` holds safe defaults: pre-orders open, ordering **off**, COD/manual **off**.
- **Server is the source of truth for orders** (`lib/orders.ts`). Inside one DB transaction, `createOrderFromCart`:
  1. reloads every product and variant;
  2. rejects inactive, unpriced or out-of-stock items;
  3. recomputes prices and shipping from the DB (client-sent prices are ignored);
  4. decrements stock atomically (`UPDATE … WHERE quantity >= n`);
  5. snapshots names and prices into `order_items`.
- **Payments are isolated** in `lib/razorpay.ts`.
  - **Order flow:** the server creates a Razorpay order. Checkout.js collects the payment on Razorpay's own page, and the server verifies the HMAC signature before marking anything paid.
  - **Webhook:** `/api/payments/razorpay/webhook` verifies `X-Razorpay-Signature` and is idempotent.
  - **Storage:** only provider IDs are stored, never card data.
  - **Without keys:** the "Pay online" option doesn't exist.
- **Customer order lookups** use the order reference plus a random access token. The token travels in the confirmation link; only its HMAC is stored, and it's compared in constant time. Without the token the page returns a 404.
- **Cart** is a DB row keyed by a random token in an httpOnly cookie (`__Host-ms_cart` in production). Only the token's hash is stored.
- **Analytics** (`lib/analytics.ts`, `components/providers/Analytics.tsx`):
  - Only after the visitor accepts the cookie banner, the browser keeps a random visitor ID (localStorage) and session ID (sessionStorage) and sends page and product events.
  - The server classifies device, referrer source and UTM. It does **not** store IP addresses.
  - "Browsing now" means sessions active in the last 5 minutes. Conversion means tracked sessions with an `ORDER_COMPLETE` event ÷ tracked sessions.
- **Founder privacy:** phone and private email live on `FounderProfile` but are **never selected** by public queries (`lib/catalogue.ts`).
  In the admin they're returned only to OWNER (`viewFounderPrivate` permission).
- **Rendering:** the root layout reads `headers()`, so every page renders per request. That gives each page a fresh CSP nonce and the current settings (for example, the pre-order toggle takes effect immediately).

## Data model (22 tables)

| Area | Tables |
|---|---|
| Customers | `users` (reserved for future accounts; checkout is guest-only today) |
| Admin & security | `admin_users`, `admin_sessions`, `audit_logs`, `rate_limits` |
| Catalogue | `product_categories`, `products`, `product_images`, `product_variants`, `ingredients`, `product_ingredients`, `inventory` |
| Cart & orders | `carts`, `cart_items`, `orders`, `order_items`, `payments` |
| Waitlist | `preorders`, `preorder_items` |
| Content | `customer_reviews` (moderated), `founder_profiles`, `contact_messages`, `site_settings` |
| Analytics | `visitor_sessions`, `website_events` |

## Roles

| Permission | OWNER | MANAGER | STAFF |
|---|:-:|:-:|:-:|
| Dashboard, orders, pre-orders, messages (view and update) | ✔ | ✔ | ✔ |
| Analytics, products, reviews, founders (public fields), pre-order export | ✔ | ✔ | |
| Founder private contact, settings, team, audit log | ✔ | | |

Defined in `src/lib/permissions.ts`; enforced in every admin API handler and page.
