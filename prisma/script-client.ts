/** Prisma client for CLI scripts (seed, admin creation). Not imported by the web app. */
import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";

export function scriptClient(urlEnv = "DATABASE_URL") {
  const url = process.env[urlEnv];
  if (!url) throw new Error(`${urlEnv} is not set`);
  const u = new URL(url);
  return new PrismaClient({
    adapter: new PrismaMariaDb({
      host: u.hostname,
      port: Number(u.port || 3306),
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      database: u.pathname.slice(1),
      allowPublicKeyRetrieval: process.env.DB_SSL !== "true",
      ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true, ca: process.env.DB_SSL_CA?.replace(/\\n/g, "\n") || undefined } : undefined,
    }),
  });
}
