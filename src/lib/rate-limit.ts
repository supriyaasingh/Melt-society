import "server-only";
import { prisma } from "./db";

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSec: number };

/**
 * Fixed-window rate limiter persisted in MySQL (rate_limits table), so limits
 * hold across restarts and multiple app instances. The upsert is a single
 * atomic, parameterised statement.
 */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
  const k = key.slice(0, 191);
  const now = new Date();
  const reset = new Date(now.getTime() + windowSec * 1000);
  await prisma.$executeRaw`
    INSERT INTO rate_limits (\`key\`, count, reset_at, updated_at)
    VALUES (${k}, 1, ${reset}, ${now})
    ON DUPLICATE KEY UPDATE
      count = IF(reset_at <= ${now}, 1, count + 1),
      reset_at = IF(reset_at <= ${now}, ${reset}, reset_at),
      updated_at = ${now}`;
  const row = await prisma.rateLimit.findUnique({ where: { key: k } });
  if (Math.random() < 0.01) {
    prisma.rateLimit.deleteMany({ where: { resetAt: { lt: now } } }).catch(() => {});
  }
  const count = row?.count ?? 1;
  const retryAfterSec = row ? Math.max(1, Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000)) : windowSec;
  return { ok: count <= limit, remaining: Math.max(0, limit - count), retryAfterSec };
}

export async function resetRateLimit(key: string) {
  await prisma.rateLimit.deleteMany({ where: { key: key.slice(0, 191) } });
}
