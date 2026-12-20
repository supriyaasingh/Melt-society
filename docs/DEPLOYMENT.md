# Deployment

The app is a standard Node.js Next.js server plus MySQL 8. Any host that runs a long-lived Node process works: a VPS, Railway, Render, AWS, DigitalOcean and so on.
Because uploads are written to disk, you need either a persistent volume for `UPLOAD_DIR` or a host where the filesystem persists between deploys.

## 1. Database

1. Create a MySQL 8 instance, ideally managed, with automated backups and TLS.
2. Edit the passwords and host in `scripts/db-users.sql`, add `REQUIRE SSL`, and run it as the DB admin. This creates:
   - `melt_app`: runtime account, data only (SELECT/INSERT/UPDATE/DELETE);
   - `melt_migrate`: migrations only.
3. Don't expose MySQL to the internet. Allow only your app server's IP.

## 2. Environment variables (set in your host's secret store, never in git)

| Variable | Value |
|---|---|
| `DATABASE_URL` | `mysql://melt_app:…@db-host:3306/melt_society` |
| `MIGRATION_DATABASE_URL` | `mysql://melt_migrate:…@db-host:3306/melt_society` (needed only where migrations run) |
| `DB_SSL` | `true` |
| `APP_SECRET` | `openssl rand -hex 32`. Keep it stable: changing it logs everyone out and invalidates order links |
| `SITE_URL` | `https://your-domain.in` (runtime; used for CSRF checks) |
| `NEXT_PUBLIC_SITE_URL` | the same URL (build time; used in metadata) |
| `TRUST_PROXY` | `true` only behind your own proxy or CDN that sets `X-Forwarded-For` |
| `UPLOAD_DIR` | an absolute path on a persistent volume |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | from the Razorpay dashboard, once your account is approved. Leave them unset until then |
| `NODE_ENV` | `production` |

## 3. Build & release

```bash
npm ci
npm run db:migrate          # prisma migrate deploy, with MIGRATION_DATABASE_URL
npm run build
npm run db:seed             # FIRST deploy only. Never run db:seed:demo in production
npm run admin:create -- --email founder@your-domain.in --name "Supriya" --role OWNER
npm start                   # or: next start -p $PORT
```

The seed is idempotent and doesn't overwrite your edits. Even so, run it only on the first deploy.

## 4. HTTPS and domain

- Serve only over HTTPS. HSTS is sent in production, and session cookies use the `__Host-` prefix, which requires HTTPS.
- Point Razorpay's webhook to `https://your-domain.in/api/payments/razorpay/webhook` and subscribe to `payment.captured`, `payment.failed` and `order.paid`.

## 5. Backups

Use `scripts/backup.sh` for an encrypted, rotated `mysqldump`. The usage notes are at the top of the file. Also:
- back up `UPLOAD_DIR`;
- copy both off-site;
- do a test restore at least once before launch, and periodically after that.

If you use a managed database's automated backups, keep them on as well.

## 6. After deploying

- [ ] Log in at `/admin` and change the temporary password.
- [ ] Settings: fill in the business email, support phone, Instagram and shipping. Keep "ordering" off until the products are ready.
- [ ] Products: set real prices, ingredients, allergens and stock, upload photos, and untick **Demo** on each one.
- [ ] Founders: add the private phone numbers (OWNER only) and edit the bios.
- [ ] Place a real test order with Razorpay **test** keys, check that the webhook arrives, then switch to live keys.
- [ ] Run `npm run test:security` against a **staging** copy, not production. The suite creates test orders.

## Deploying on Vercel

`vercel.json` tells Vercel this is a Next.js app and makes it build with `npm run vercel-build` (`scripts/vercel-build.mjs`).
When a database is configured, every deploy:
1. applies migrations;
2. runs the base seed (idempotent: your edits are never overwritten);
3. creates the first OWNER admin from `ADMIN_BOOTSTRAP_EMAIL` + `ADMIN_PASSWORD`, but only if no admin exists yet. It never changes an existing account.

If any database step fails, the build fails and the previous deploy stays live.

**Setup from a phone or browser:**
1. Create a free MySQL database, for example Aiven (console.aiven.io → Create service → MySQL → Free plan). From its Overview page, copy the **Service URI** and download the **CA certificate**.
2. In Vercel → Project → Settings → Environment Variables, add:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the Service URI, starting with `mysql://`. **Remove** the `?ssl-mode=REQUIRED` part at the end |
   | `DB_SSL` | `true` |
   | `DB_SSL_CA` | the whole text of the CA certificate file, from `-----BEGIN CERTIFICATE-----` to `-----END CERTIFICATE-----` |
   | `APP_SECRET` | at least 64 random letters and numbers (a password manager's generator works) |
   | `SITE_URL`, `NEXT_PUBLIC_SITE_URL` | `https://melt-society.vercel.app` (or your domain later) |
   | `TRUST_PROXY` | `true` |
   | `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_NAME`, `ADMIN_PASSWORD` | your admin login. The password must be at least 12 characters |

3. Go to Deployments → ⋯ → **Redeploy**.
4. Check `https://melt-society.vercel.app/api/health`. It should say `"database":"ok"`.
5. Log in at `/admin`, change your password, then delete `ADMIN_PASSWORD` in Vercel.

**Notes:**
- **Without a database, the public pages still load:**
  - **No `DATABASE_URL` at all:** read-only mode. The pages show the starter content (no prices), pre-orders, ordering and payments are off, forms answer "not open yet", and admin login is refused.
  - **Database set but unreachable or not migrated:** public pages load with empty product lists and safe defaults (ordering and payments off). Vercel's runtime logs show `[db] … unavailable` lines.
  - In both cases `/api/health` reports the state.
- With one database account, the app also uses it for migrations. For least privilege later, create `melt_app` and `melt_migrate` with `scripts/db-users.sql` (using `'%'` as host). Then set `DATABASE_URL` to `melt_app` and `MIGRATION_DATABASE_URL` to `melt_migrate`.
- **Image uploads:** Vercel's filesystem is temporary, so images uploaded in the admin will **not** persist there.
  - Until object storage (Vercel Blob / S3 / Cloudflare R2) is added, the bundled art and the founder photos in `public/` are used.
  - Adding it needs a storage account and its credentials from you.
