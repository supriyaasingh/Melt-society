import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Migrations run with the privileged MIGRATION_DATABASE_URL account.
// The running app uses DATABASE_URL (data-only privileges) — see src/lib/db.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("MIGRATION_DATABASE_URL"),
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});
