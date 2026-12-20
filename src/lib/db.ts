import "server-only";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Single Prisma client per server process. Uses the low-privilege runtime
 * account in DATABASE_URL (SELECT/INSERT/UPDATE/DELETE only).
 * All queries are parameterised by Prisma — never build SQL from strings.
 */
/** True once DATABASE_URL is set. Without it the public site runs in read-only fallback mode. */
export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not configured");
  const u = new URL(url);
  const adapter = new PrismaMariaDb({
    host: u.hostname,
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.replace(/^\//, ""),
    connectionLimit: Number(process.env.DB_POOL_SIZE || 10),
    // MySQL 8 caching_sha2_password over non-TLS local connections.
    // In production prefer TLS: set DB_SSL=true.
    allowPublicKeyRetrieval: process.env.DB_SSL !== "true",
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true, ca: process.env.DB_SSL_CA?.replace(/\\n/g, "\n") || undefined } : undefined,
  });
  return new PrismaClient({ adapter });
}

const g = globalThis as unknown as { __prisma?: PrismaClient };
function getClient(): PrismaClient {
  if (!g.__prisma) g.__prisma = createClient();
  return g.__prisma;
}

/**
 * Created lazily on first use, so `next build` (e.g. on Vercel) does not need
 * database credentials. A missing DATABASE_URL still fails loudly at first query.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_t, prop) {
    const client = getClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
