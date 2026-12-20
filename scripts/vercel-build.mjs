/**
 * Build command for hosted deploys (Vercel): `npm run vercel-build`.
 *
 * If a database is configured (MIGRATION_DATABASE_URL or DATABASE_URL), it first
 *   1. applies migrations   (prisma migrate deploy)
 *   2. runs the base seed    (idempotent: never overwrites your edits)
 *   3. creates the first OWNER admin from ADMIN_BOOTSTRAP_EMAIL + ADMIN_PASSWORD,
 *      only if no admin account exists yet
 * and then builds the app. With no database configured it just builds.
 * Any database step failing fails the build, so the previous deploy stays live.
 */
import { execSync } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const run = (cmd, env = process.env) => execSync(cmd, { stdio: "inherit", env });
const dbUrl = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;

run("npx prisma generate");

if (!dbUrl) {
  console.log("ℹ No DATABASE_URL set: skipping database setup. The site will show an error page until one is configured.");
} else {
  // Prisma's migration engine takes TLS settings as URL parameters.
  const u = new URL(dbUrl);
  if (process.env.DB_SSL === "true") {
    u.searchParams.set("sslaccept", "strict");
    if (process.env.DB_SSL_CA) {
      const dir = mkdtempSync(join(tmpdir(), "melt-ca-"));
      const caPath = join(dir, "ca.pem");
      writeFileSync(caPath, process.env.DB_SSL_CA.replace(/\\n/g, "\n"), { mode: 0o600 });
      u.searchParams.set("sslcert", caPath);
    }
  }
  console.log(`▶ Database setup on ${u.hostname}`);
  run("npx prisma migrate deploy", { ...process.env, MIGRATION_DATABASE_URL: u.toString() });
  run("npx tsx prisma/seed.ts");
  run("npx tsx scripts/bootstrap-admin.ts");
}

run("npx next build");
