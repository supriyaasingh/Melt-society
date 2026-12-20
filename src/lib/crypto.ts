import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

function appSecret(): string {
  const s = process.env.APP_SECRET;
  if (!s || s.length < 32) {
    throw new Error("APP_SECRET must be set to at least 32 characters (openssl rand -hex 32)");
  }
  return s;
}

/** Cryptographically random URL-safe token. */
export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

/** Keyed hash (HMAC-SHA256, hex). Used for session/cart/order tokens and IP hashing. */
export const keyedHash = (value: string) =>
  createHmac("sha256", appSecret()).update(value).digest("hex");

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

/** Human-friendly unguessable reference, e.g. MS-7K3P9Q. */
export function randomReference(prefix: string, length = 7): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
  return `${prefix}-${out}`;
}
