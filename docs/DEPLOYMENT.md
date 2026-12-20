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

Vercel can host this app. Keep these points in mind:

1. **Branch.** Vercel deploys the repository's **production branch** (normally `main`). Make sure the code is on that branch, or change it in Vercel → Project → Settings → Git → Production Branch.
2. **Database.** Vercel doesn't host MySQL. Create a hosted MySQL 8 database (e.g. Aiven, Railway, TiDB Cloud, DigitalOcean or AWS RDS) that accepts TLS connections from the internet.
   - Run `scripts/db-users.sql` on it, using `'%'` instead of `'localhost'` for the host and adding `REQUIRE SSL`.
   - From your own computer, with `MIGRATION_DATABASE_URL` pointing at it, run `npm run db:migrate`, `npm run db:seed` and `npm run admin:create -- …` once.
3. **Environment variables.** Set these in Vercel → Project → Settings → Environment Variables, for Production:
   - `DATABASE_URL` (the `melt_app` account);
   - `DB_SSL=true`;
   - `APP_SECRET`;
   - `SITE_URL` and `NEXT_PUBLIC_SITE_URL` = `https://<your-project>.vercel.app`, or your domain;
   - `TRUST_PROXY=true`;
   - the Razorpay keys, once you have them.

   Redeploy after changing them. The build itself needs no variables.
4. **Image uploads.** Vercel's filesystem is temporary, so images uploaded in the admin will **not** persist there.
   - Until object storage (Vercel Blob / S3 / Cloudflare R2) is added, keep using the bundled art and the founder photos in `public/`.
   - Adding it needs a storage account and its credentials from you.
