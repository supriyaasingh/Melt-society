import "server-only";
import { isDatabaseConfigured } from "./db";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { keyedHash } from "./crypto";
import { rateLimit } from "./rate-limit";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export function jsonError(status: number, error: string, extra?: Record<string, unknown>, headers?: HeadersInit) {
  return NextResponse.json({ error, ...extra }, { status, headers });
}

/** Client IP. Only trusts X-Forwarded-For when TRUST_PROXY=true (i.e. behind your own reverse proxy). */
export function clientIp(req: NextRequest | Request): string {
  if (process.env.TRUST_PROXY === "true") {
    const xff = req.headers.get("x-forwarded-for");
    if (xff) return xff.split(",")[0].trim();
    const real = req.headers.get("x-real-ip");
    if (real) return real.trim();
  }
  return "direct";
}

export const ipHash = (req: NextRequest | Request) => keyedHash(`ip:${clientIp(req)}`);

function allowedOrigins(req: Request): Set<string> {
  const set = new Set<string>();
  const site = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (site) {
    try {
      set.add(new URL(site).origin);
    } catch {}
  }
  const host = req.headers.get("host");
  if (host) {
    const proto = process.env.NODE_ENV === "production" ? "https" : "http";
    set.add(`${proto}://${host}`);
  }
  return set;
}

/**
 * CSRF defence for state-changing requests: the browser-supplied Origin must
 * match this site. (Admin cookies are also SameSite=Strict.)
 */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (origin) {
    if (!allowedOrigins(req).has(origin)) throw new HttpError(403, "Cross-site request blocked");
    return;
  }
  const site = req.headers.get("sec-fetch-site");
  if (site === "same-origin") return;
  throw new HttpError(403, "Cross-site request blocked");
}

/** Read and validate a JSON body with a hard size limit. */
export async function readJson<T extends z.ZodType>(req: Request, schema: T, maxBytes = 32_000): Promise<z.infer<T>> {
  const type = req.headers.get("content-type") || "";
  if (!type.toLowerCase().startsWith("application/json")) throw new HttpError(415, "Expected JSON");
  const len = Number(req.headers.get("content-length") || 0);
  if (len > maxBytes) throw new HttpError(413, "Request too large");
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, "Request too large");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path.join(".") || "_";
      if (!fields[k]) fields[k] = issue.message;
    }
    throw new HttpError(422, "Please check the highlighted fields", { fields });
  }
  return parsed.data;
}

export async function enforceRateLimit(req: Request, bucket: string, limit: number, windowSec: number) {
  const r = await rateLimit(`${bucket}:${ipHash(req)}`, limit, windowSec);
  if (!r.ok) {
    throw new HttpError(429, "Too many requests — please slow down and try again shortly.", {
      retryAfter: r.retryAfterSec,
    });
  }
}

type Handler<C> = (req: NextRequest, ctx: C) => Promise<Response>;

/** Wrap a route handler: converts HttpErrors to JSON, hides internal errors. */
export function route<C = unknown>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (err) {
      if (err instanceof HttpError) {
        const headers: Record<string, string> = {};
        if (err.status === 429 && err.extra?.retryAfter) headers["Retry-After"] = String(err.extra.retryAfter);
        return jsonError(err.status, err.message, err.extra, headers);
      }
      if (err instanceof z.ZodError) return jsonError(400, "Invalid request");
      if (!isDatabaseConfigured()) return jsonError(503, "We're not open for this just yet. Please check back soon!");
      console.error("[api] unhandled error", req.method, req.nextUrl.pathname, err);
      return jsonError(500, "Something went wrong on our side. Please try again.");
    }
  };
}
