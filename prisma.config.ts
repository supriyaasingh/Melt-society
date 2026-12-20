import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations run with the privileged MIGRATION_DATABASE_URL account.
// The running app uses DATABASE_URL (data-only privileges) — see src/lib/db.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Optional at build time: `prisma generate` (run by `npm run build`, e.g. on Vercel)
    // needs no database. `prisma migrate` fails clearly if it is missing.
    url: process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL || "",
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});
