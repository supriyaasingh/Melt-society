-- ─────────────────────────────────────────────────────────────
-- The Melt Society — least-privilege MySQL accounts.
-- Run once as a MySQL administrator. Replace both passwords with long random
-- values (e.g. `openssl rand -base64 32`) and store them ONLY in your
-- secret store / .env — never in git.
-- In production, replace 'localhost' with your app server's host and add
-- REQUIRE SSL to both CREATE USER statements.
-- ─────────────────────────────────────────────────────────────

CREATE DATABASE IF NOT EXISTS melt_society CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Runtime account used by the website (DATABASE_URL): data access only, no DDL.
CREATE USER IF NOT EXISTS 'melt_app'@'localhost' IDENTIFIED BY 'REPLACE_WITH_RANDOM_PASSWORD_1';
GRANT SELECT, INSERT, UPDATE, DELETE ON melt_society.* TO 'melt_app'@'localhost';

-- Migration account (MIGRATION_DATABASE_URL): used only by `prisma migrate deploy`.
CREATE USER IF NOT EXISTS 'melt_migrate'@'localhost' IDENTIFIED BY 'REPLACE_WITH_RANDOM_PASSWORD_2';
GRANT ALL PRIVILEGES ON melt_society.* TO 'melt_migrate'@'localhost';

-- Local development only: shadow database for `prisma migrate dev`. Skip in production.
-- CREATE DATABASE IF NOT EXISTS melt_society_shadow;
-- GRANT ALL PRIVILEGES ON melt_society_shadow.* TO 'melt_migrate'@'localhost';

FLUSH PRIVILEGES;
