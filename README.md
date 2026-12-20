# The Melt Society

> Life is short. Make it melt. — launching 2027

Storefront, pre-order waitlist and admin dashboard for **The Melt Society**, a Gen-Z premium chocolate brand.
It's built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Prisma 7 and MySQL 8.

| Doc | What's in it |
|---|---|
| [`docs/CHECKLIST.md`](docs/CHECKLIST.md) | **Start here.** What's done, what you still need to configure, the pre-launch checklist |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | How the code is organised and why |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Threat model, controls, privacy, test results |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Production setup, database users, TLS, backups |

## What's inside

- **Storefront:**
  - Animated chocolate-bomb hero, catalogue with 5 categories, quick view and product pages.
  - Product pages cover ingredients, allergens, serving, how-to-melt and reviews.
  - Cart, guest checkout, order confirmation, pre-order waitlist, *Meet the Society*, contact, and draft legal pages.
- **Payments:**
  - Razorpay-ready: server-side order creation and HMAC signature and webhook verification.
  - Online payment appears **only** once the Razorpay keys are configured.
  - Cash on delivery and manual payment appear only if an admin switches them on.
  - The site never simulates a payment and never handles or stores card data.
- **Admin (`/admin`):**
  - Analytics: visitors, live, pages, sources, devices, funnel and conversion.
  - Management: orders, pre-orders (with an open/close toggle and CSV export), products and images, reviews, messages, founders, settings, team (OWNER / MANAGER / STAFF) and an audit log.
- **Privacy-first analytics:** first-party and consent-based. It stores no IP addresses and uses no third-party trackers.

## Local setup

Prerequisites: Node 20.9+ and MySQL 8.

```bash
npm install
cp .env.example .env                 # then fill in real values (never commit .env)
openssl rand -hex 32                 # → APP_SECRET
```

Create the database and the two least-privilege accounts (edit the passwords first):

```bash
sudo mysql < scripts/db-users.sql
# local dev also needs the shadow DB lines at the bottom of that file (uncomment them)
```

Run migrations and seed the base content:

```bash
npm run db:migrate          # prisma migrate deploy (uses MIGRATION_DATABASE_URL)
npm run db:seed             # categories, placeholder products (no prices), founders, default settings
npm run db:seed:demo        # OPTIONAL, local only: demo prices/stock so you can test checkout
```

Create your first admin and start the app:

```bash
npm run admin:create -- --email you@yourdomain.in --name "Supriya" --role OWNER
# prints a one-time temporary password; change it at /admin/account after logging in
npm run dev                 # http://localhost:3000  ·  admin at /admin
```

> `db:seed:demo` refuses to run when `NODE_ENV=production`. Demo products are flagged `isDemo` and clearly marked in the admin.

## Scripts

| Command | |
|---|---|
| `npm run dev` / `build` / `start` | develop / production build / serve |
| `npm run lint` · `npm run typecheck` | ESLint · `tsc --noEmit` |
| `npm test` | unit tests (Vitest) |
| `npm run test:security` | black-box security suite against a running server. See below for the env it needs |
| `npm run test:e2e` | Playwright end-to-end, responsive and performance suite against a running server |
| `npm run db:migrate` / `db:migrate:dev` | apply migrations / create a new migration (dev) |
| `npm run db:seed` / `db:seed:demo` | base content / local demo data |
| `npm run admin:create` | create or reset an admin account |

### Running the security and e2e suites

Both suites run against a server. They read these environment variables:

```bash
BASE_URL=http://localhost:3100 \
OWNER_EMAIL=... OWNER_PASSWORD=... MANAGER_EMAIL=... MANAGER_PASSWORD=... STAFF_EMAIL=... STAFF_PASSWORD=... \
npm run test:security
```

Optionally set `RESET_RATE_LIMITS="mysql -u<admin> melt_society"` so the suite can clear the `rate_limits` table between runs. The lockout and rate-limit tests otherwise trip on a second run within 15 minutes.

Run them **only against a local or staging database with demo data**: they create test orders, pre-orders and reviews.
Create the three test admins with `npm run admin:create` on that database.

## Project status

The code is complete and tested; the business details still need to be filled in.
See [`docs/CHECKLIST.md`](docs/CHECKLIST.md) for exactly what's left for the founders to configure (prices, ingredients, Razorpay keys, legal details and so on).
