# Development & launch checklist

## ✅ Built and tested

- [x] **Brand design system**
  - Fraunces display, DM Sans body and Caveat accent fonts.
  - The six brand colours.
  - Chocolate-drip motifs and SVG chocolate art.
  - Reduced-motion support.
- [x] **Home:**
  - animated chocolate-bomb hero (cracks open with marshmallows and steam; tap to replay);
  - category world and how-to-melt steps;
  - founders section and pre-order band.
- [x] **Catalogue:**
  - 5 categories with filters;
  - product cards with quick view;
  - availability badges ("Price at launch", "Sold out", "In stock").
- [x] **Product pages:**
  - flavours/variants, quantity selector and stock;
  - ingredients, allergens, serving and preparation;
  - how-to-melt instructions for bombs;
  - moderated reviews.
- [x] **Ordering:**
  - cart drawer and cart page;
  - guest checkout with Indian address validation, shipping and totals;
  - order confirmation page (private link).
- [x] **Payments:**
  - Razorpay integration with server-verified signature and webhook;
  - COD and manual payment behind admin switches.
  - No simulated payments; no card data.
- [x] **Pre-order waitlist** (no payment taken), with an admin open/close toggle and CSV export.
- [x] **Meet the Society:**
  - your real group photo: colour graded and cropped, faces unaltered;
  - four founder cards with name tags placed on the right people.
- [x] **Other pages:**
  - contact form (stored in admin → Messages);
  - draft legal pages (privacy, terms, refunds, shipping);
  - cookie consent.
- [x] **Admin dashboard:**
  - overview and analytics (visitors, unique, live, page views, top products, sources, devices, pages, funnel, conversion, revenue);
  - orders, pre-orders, products and images, reviews, messages, founders, settings, team and roles, audit log, account.
- [x] **Database and tooling:**
  - MySQL schema with 22 tables and migrations;
  - seeds and a local demo seed;
  - least-privilege DB users;
  - encrypted backup script.
- [x] **Security and testing:**
  - security controls and tests;
  - responsive tests on 6 device sizes;
  - mobile performance budget.

## ⚙️ Needs you: business details I could not invent

Most of these are set in **/admin**, with no code change needed.

| What | Where | Notes |
|---|---|---|
| **Product prices** | Admin → Products | Every product currently shows "Price at launch" and cannot be ordered |
| **Ingredients, allergens, net weight, shelf life** | Admin → Products | Left empty on purpose. The seeded flavour names are illustrative, so rename or remove them freely |
| **Stock levels** | Admin → Products → variants | All 0 |
| **Real product photos** | Admin → Products → images | Until then, illustrated SVG art is shown |
| **Untick "Demo"** on each finished product | Admin → Products | The overview banner disappears when none are left |
| **Founder phone numbers** (private) | Admin → Founders (OWNER only) | Shown as `[TO BE ADDED]`. Never displayed publicly |
| **Founder bios and roles** | Admin → Founders | Currently short generic placeholders; please write your own |
| **Business email, support phone and hours, Instagram** | Admin → Settings | Until filled, the site shows "coming soon" or hides them |
| **Shipping fee / free-shipping threshold** | Admin → Settings | Currently ₹0 / none |
| **Turn on ordering** (and COD/manual payment if you want them) | Admin → Settings | Off by default. Pre-orders are open |
| **Razorpay keys** | Host environment variables | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. Please set these yourself in your host's secret store and don't share them in chat. Test with test keys first |
| **Legal details** | `src/content/legal.tsx` | Placeholders: registered business name and address, GSTIN, FSSAI licence number, grievance officer name and contact, data retention periods, refund/shipping specifics |
| **Legal review** | — | The legal pages are drafts. Have them reviewed before launch. The site does not claim DPDP or other compliance |
| **Domain + hosting + MySQL** | see `docs/DEPLOYMENT.md` | Also set `SITE_URL` / `NEXT_PUBLIC_SITE_URL` to the real domain |

## 🚀 Pre-launch checklist

- [ ] Production DB is created with `scripts/db-users.sql` (TLS on, not public).
- [ ] Secrets are set in the host's secret store; `APP_SECRET` is freshly generated.
- [ ] `npm run db:migrate` and `npm run db:seed` have been run. **Not** `db:seed:demo`.
- [ ] Each founder has their own admin account (`admin:create`), with roles that fit their work. Temporary passwords are changed.
- [ ] All products have real prices, ingredients, allergens, stock and photos; Demo is unticked.
- [ ] Settings are complete; legal placeholders are filled and reviewed.
- [ ] Razorpay test order succeeds end to end and the webhook is received; then switch to live keys.
- [ ] Backups are running and a restore has been tested.
- [ ] `npm run test:security` and `npm run test:e2e` pass against staging.
- [ ] HTTPS is on, and the domain is set in `SITE_URL` and `NEXT_PUBLIC_SITE_URL`.

## Later improvements (not built)

- Two-factor authentication for admin logins.
- Customer accounts (the `users` table is ready) and order history.
- Transactional emails (order confirmation, shipping updates). These need an email provider and credentials from you.
- Discount codes; GST invoices.
