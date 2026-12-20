#!/usr/bin/env node
/**
 * Black-box security tests against a running server.
 *   BASE_URL=http://localhost:3100 \
 *   OWNER_EMAIL=… OWNER_PASSWORD=… MANAGER_EMAIL=… MANAGER_PASSWORD=… STAFF_EMAIL=… STAFF_PASSWORD=… \
 *   node tests/security/run.mjs
 * Requires demo data (npm run db:seed:demo) and three local test admins. Never point this at production.
 * Set RESET_RATE_LIMITS="mysql -uroot melt_society" to clear rate-limit buckets before running.
 */
import { execSync } from "node:child_process";
import { deflateSync } from "node:zlib";

const BASE = process.env.BASE_URL || "http://localhost:3100";
const ORIGIN = new URL(BASE).origin;
const env = (k) => {
  if (!process.env[k]) throw new Error(`Set ${k}`);
  return process.env[k];
};
if (process.env.RESET_RATE_LIMITS) execSync(`${process.env.RESET_RATE_LIMITS} -e "DELETE FROM rate_limits"`);

let pass = 0, fail = 0;
const results = [];
async function test(name, fn) {
  try {
    await fn();
    pass++;
    results.push(`  ✔ ${name}`);
  } catch (e) {
    fail++;
    results.push(`  ✘ ${name}\n      → ${e.message}`);
  }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

class Client {
  jar = new Map();
  async req(path, { method = "GET", body, headers = {}, origin = ORIGIN, raw } = {}) {
    const h = { ...headers };
    if (origin) h.origin = origin;
    if (body !== undefined && !raw) h["content-type"] = "application/json";
    if (this.jar.size) h.cookie = [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ");
    const res = await fetch(BASE + path, { method, headers: h, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined), redirect: "manual" });
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [kv] = c.split(";");
      const i = kv.indexOf("=");
      const k = kv.slice(0, i), v = kv.slice(i + 1);
      if (!v || /max-age=0|expires=thu, 01 jan 1970/i.test(c)) this.jar.delete(k); else this.jar.set(k, v);
    }
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch {}
    return { status: res.status, headers: res.headers, text, json };
  }
  async login(email, password) {
    const r = await this.req("/api/admin/auth/login", { method: "POST", body: { email, password } });
    assert(r.status === 200, `login ${email} → ${r.status} ${r.text}`);
    return this;
  }
}

const anon = new Client();
const owner = await new Client().login(env("OWNER_EMAIL"), env("OWNER_PASSWORD"));
const manager = await new Client().login(env("MANAGER_EMAIL"), env("MANAGER_PASSWORD"));
const staff = await new Client().login(env("STAFF_EMAIL"), env("STAFF_PASSWORD"));

// ── Security headers ──────────────────────────────────────────
await test("security headers on public pages", async () => {
  const r = await anon.req("/");
  const csp = r.headers.get("content-security-policy") || "";
  assert(/script-src 'self' 'nonce-/.test(csp) && !/unsafe-inline'[^;]*script|script-src[^;]*unsafe-inline/.test(csp), "CSP must use nonces, no unsafe-inline scripts");
  assert(csp.includes("frame-ancestors 'none'"), "frame-ancestors");
  assert(r.headers.get("x-content-type-options") === "nosniff", "nosniff");
  assert(r.headers.get("x-frame-options") === "DENY", "XFO");
  assert(!r.headers.get("x-powered-by"), "x-powered-by leaked");
});

// ── Broken access control / auth bypass ───────────────────────
await test("admin pages redirect anonymous users to login", async () => {
  for (const p of ["/admin", "/admin/orders", "/admin/settings", "/admin/founders", "/admin/preorders"]) {
    const r = await anon.req(p);
    assert([302, 307, 308].includes(r.status) && r.headers.get("location")?.includes("/admin/login"), `${p} → ${r.status}`);
  }
});
await test("admin APIs return 401 without a session", async () => {
  for (const [m, p] of [["PUT", "/api/admin/settings"], ["POST", "/api/admin/products"], ["GET", "/api/admin/preorders/export"], ["PATCH", "/api/admin/orders/1"], ["PATCH", "/api/admin/founders/1"]]) {
    const r = await anon.req(p, { method: m, body: m === "GET" ? undefined : {} });
    assert(r.status === 401, `${m} ${p} → ${r.status}`);
  }
});
await test("forged session cookie is rejected", async () => {
  const c = new Client();
  for (const name of ["ms_admin", "__Host-ms_admin"]) c.jar.set(name, "forged-token-value-123456");
  const r = await c.req("/api/admin/preorders/export");
  assert(r.status === 401, `export with forged cookie → ${r.status}`);
  const p = await c.req("/admin/orders");
  assert([302, 307].includes(p.status) && p.headers.get("location")?.includes("/admin/login"), `page with forged cookie → ${p.status}`);
});
await test("session cookie is HttpOnly + SameSite=Strict", async () => {
  const res = await fetch(BASE + "/api/admin/auth/login", { method: "POST", headers: { origin: ORIGIN, "content-type": "application/json" }, body: JSON.stringify({ email: env("OWNER_EMAIL"), password: env("OWNER_PASSWORD") }) });
  const c = res.headers.getSetCookie().find((x) => /ms_admin=/.test(x)) || "";
  assert(/httponly/i.test(c) && /samesite=strict/i.test(c), `cookie flags: ${c}`);
});
await test("STAFF cannot change settings, products or founders", async () => {
  assert((await staff.req("/api/admin/settings", { method: "PUT", body: {} })).status === 403, "settings");
  assert((await staff.req("/api/admin/products", { method: "POST", body: {} })).status === 403, "products");
  assert((await staff.req("/api/admin/preorders/export")).status === 403, "export");
  assert((await staff.req("/api/admin/founders/1", { method: "PATCH", body: {} })).status === 403, "founders");
  const p = await staff.req("/admin/settings");
  assert([302, 307].includes(p.status) && p.headers.get("location")?.includes("denied"), `settings page → ${p.status}`);
});
await test("MANAGER cannot read or change founder private details", async () => {
  const r = await manager.req("/api/admin/founders/1", { method: "PATCH", body: { name: "Supriya", roleTitle: "Co-founder", bio: "A bio that is long enough.", isVisible: true, sortOrder: 1, phone: "9876543210" } });
  assert(r.status === 403, `manager private edit → ${r.status}`);
  assert((await manager.req("/api/admin/users", { method: "POST", body: {} })).status === 403, "manager create admin");
});

// ── Sensitive information exposure ───────────────────────────
await test("founder phone numbers never reach public pages or non-owner admins", async () => {
  const marker = "9123456780";
  const founders = await owner.req("/admin/founders");
  assert(founders.status === 200, "owner founders page");
  const set = await owner.req("/api/admin/founders/1", { method: "PATCH", body: { name: "Supriya", roleTitle: "Co-founder", bio: "One quarter of The Melt Society and one hundred percent chocolate-obsessed.", isVisible: true, sortOrder: 1, phone: marker, favourite: "", funFact: "" } });
  assert(set.status === 200, `owner set phone → ${set.status} ${set.text}`);
  try {
    for (const p of ["/", "/about", "/contact", "/shop"]) assert(!(await anon.req(p)).text.includes(marker), `phone leaked on ${p}`);
    assert(!(await manager.req("/admin/founders")).text.includes(marker), "phone leaked to MANAGER");
    assert((await owner.req("/admin/founders")).text.includes(marker), "owner should see phone");
  } finally {
    await owner.req("/api/admin/founders/1", { method: "PATCH", body: { name: "Supriya", roleTitle: "Co-founder", bio: "One quarter of The Melt Society and one hundred percent chocolate-obsessed. Supriya helps turn our kitchen experiments into the little moments of melt we can't wait to share with you.", isVisible: true, sortOrder: 1, phone: "", privateEmail: "", favourite: "", funFact: "" } });
  }
});
await test("errors don't leak stack traces or internals", async () => {
  const r = await anon.req("/api/cart", { method: "POST", raw: "{bad json", headers: { "content-type": "application/json" } });
  assert(r.status === 400 && !/at |prisma|stack|node_modules/i.test(r.text), `→ ${r.status} ${r.text}`);
  const n = await anon.req("/api/admin/orders/abc", { method: "PATCH", body: {} });
  assert(n.status === 401, "unauth first");
  const o = await owner.req("/api/admin/orders/not-a-number", { method: "PATCH", body: {} });
  assert(o.status === 400 && !/prisma|stack/i.test(o.text), `bad id → ${o.status} ${o.text}`);
});
await test("no secrets in client bundles", async () => {
  const html = (await anon.req("/")).text;
  const scripts = [...html.matchAll(/src="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1]);
  assert(scripts.length > 0, "found scripts");
  for (const s of scripts) {
    const js = (await anon.req(s)).text;
    assert(!/DATABASE_URL|APP_SECRET|RAZORPAY_KEY_SECRET|mysql:\/\//.test(js), `secret-like string in ${s}`);
  }
});

// ── CSRF ──────────────────────────────────────────────────────
await test("cross-site POSTs are blocked (Origin check)", async () => {
  assert((await anon.req("/api/admin/auth/login", { method: "POST", body: { email: "a@b.co", password: "x" }, origin: "https://evil.example" })).status === 403, "login");
  assert((await owner.req("/api/admin/settings", { method: "PUT", body: {}, origin: "https://evil.example" })).status === 403, "settings");
  assert((await anon.req("/api/cart", { method: "POST", body: { variantId: 1, quantity: 1 }, origin: null })).status === 403, "no origin");
});

// ── Injection ─────────────────────────────────────────────────
await test("SQL injection payloads are treated as data", async () => {
  const r = await anon.req("/shop?q=" + encodeURIComponent("' OR 1=1 -- "));
  assert(r.status === 200 && r.text.includes("No chocolates match"), "search injection returned products");
  const r2 = await anon.req("/shop?category=" + encodeURIComponent("x' OR '1'='1"));
  assert(r2.status === 200 && r2.text.includes("No chocolates match"), "category injection");
  assert((await anon.req("/shop/" + encodeURIComponent("' OR 1=1"))).status === 404, "slug injection");
  assert((await anon.req("/api/admin/auth/login", { method: "POST", body: { email: "' OR '1'='1", password: "' OR '1'='1" } })).status === 422, "login injection");
  assert((await anon.req("/api/cart", { method: "POST", body: { variantId: "1 OR 1=1", quantity: 1 } })).status === 422, "cart injection");
});
await test("stored XSS is escaped in the admin dashboard", async () => {
  const payload = `<script>alert('xss')</script><img src=x onerror=alert(1)>`;
  const r = await anon.req("/api/contact", { method: "POST", body: { type: "GENERAL", name: "Xss Tester", email: "xss@example.test", subject: "XSS check " + payload, message: "Hello " + payload, acceptPrivacy: true } });
  assert(r.status === 200, `contact → ${r.status} ${r.text}`);
  const page = (await owner.req("/admin/messages")).text;
  assert(!page.includes("<script>alert('xss')</script>") && !page.includes("<img src=x onerror"), "raw payload rendered");
  assert(page.includes("&lt;script&gt;"), "escaped payload not found");
});

// ── Business logic ────────────────────────────────────────────
await test("server ignores tampered prices and enforces stock", async () => {
  const shopper = new Client();
  const page = await shopper.req("/shop/the-classic-melt");
  assert(page.status === 200, "product page");
  const cart = await shopper.req("/api/cart");
  const view = (await shopper.req("/api/cart", { method: "POST", body: { variantId: 1, quantity: 2, pricePaise: 1 } })).json;
  assert(view?.items?.[0]?.unitPricePaise > 1, "client price accepted in cart");
  assert(cart.status === 200, "cart get");
  const tooMany = await shopper.req("/api/cart", { method: "POST", body: { variantId: 1, quantity: 999 } });
  assert(tooMany.status === 422, `qty 999 → ${tooMany.status}`);
  const order = await shopper.req("/api/checkout", { method: "POST", body: { name: "Price Tamper", email: "tamper@example.test", phone: "9876543210", addressLine1: "1 Test Street", city: "Pune", state: "Maharashtra", pincode: "411001", paymentMethod: "COD", acceptTerms: true, totalPaise: 100, subtotalPaise: 100 } });
  assert(order.status === 200, `checkout → ${order.status} ${order.text}`);
  const conf = await shopper.req(order.json.confirmUrl);
  assert(conf.status === 200 && conf.text.includes("₹"), "confirmation");
  assert(!conf.text.includes("₹1<"), "tampered total shown");
  assert((await anon.req(`/order/${order.json.orderNumber}?t=wrongtoken`)).status === 404, "order page with wrong token must 404");
  assert((await anon.req(`/order/${order.json.orderNumber}`)).status === 404, "order page without token must 404");
});
await test("online payment cannot be faked", async () => {
  const r = await anon.req("/api/payments/razorpay/verify", { method: "POST", body: { orderNumber: "MS-AAAAAAA", accessToken: "x", razorpay_order_id: "order_x", razorpay_payment_id: "pay_x", razorpay_signature: "00" } });
  assert(r.status === 404 || r.status === 400, `verify → ${r.status}`);
  const w = await anon.req("/api/payments/razorpay/webhook", { method: "POST", body: { event: "payment.captured" }, origin: null });
  assert(w.status === 401, `webhook unsigned → ${w.status}`);
  const c = new Client();
  await c.req("/api/cart", { method: "POST", body: { variantId: 1, quantity: 1 } });
  const rp = await c.req("/api/checkout", { method: "POST", body: { name: "Rp Test", email: "rp@example.test", phone: "9876543210", addressLine1: "1 Test Street", city: "Pune", state: "Maharashtra", pincode: "411001", paymentMethod: "RAZORPAY", acceptTerms: true } });
  assert(rp.status === 422, `RAZORPAY without config must be refused → ${rp.status}`);
});

// ── File uploads ──────────────────────────────────────────────
function tinyPng() {
  const crc = (buf) => { let c, crcTable = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; } let x = 0xffffffff; for (const b of buf) x = crcTable[(x ^ b) & 0xff] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(2, 0); ihdr.writeUInt32BE(2, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.from([0, 255, 0, 0, 255, 0, 0, 0, 255, 0, 0, 255, 0, 0]);
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
async function upload(client, buf, name, type) {
  const fd = new FormData();
  fd.append("file", new Blob([buf], { type }), name);
  const h = { origin: ORIGIN, cookie: [...client.jar].map(([k, v]) => `${k}=${v}`).join("; ") };
  const res = await fetch(`${BASE}/api/admin/products/8/images`, { method: "POST", headers: h, body: fd });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}
await test("malicious uploads are rejected; valid images are re-encoded", async () => {
  assert((await upload(owner, Buffer.from("<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>"), "evil.png", "image/png")).status === 415, "svg as png");
  assert((await upload(owner, Buffer.from("<html><script>alert(1)</script></html>"), "x.jpg", "image/jpeg")).status === 415, "html as jpg");
  assert((await upload(owner, Buffer.alloc(6 * 1024 * 1024, 1), "big.png", "image/png")).status === 413, "oversized");
  assert((await upload(staff, tinyPng(), "ok.png", "image/png")).status === 403, "staff upload");
  const ok = await upload(owner, tinyPng(), "ok.png", "image/png");
  assert(ok.status === 200 && /^\/media\/[a-f0-9]{32}\.webp$/.test(ok.json.url), `valid upload → ${ok.status} ${JSON.stringify(ok.json)}`);
  const m = await anon.req(ok.json.url);
  assert(m.status === 200 && m.headers.get("content-type") === "image/webp" && /sandbox/.test(m.headers.get("content-security-policy") || ""), "media headers");
  await owner.req(`/api/admin/products/8/images?imageId=${ok.json.id}`, { method: "DELETE" });
});
await test("media route blocks path traversal", async () => {
  for (const p of ["/media/..%2F..%2F.env", "/media/%2e%2e%2fpackage.json", "/media/abc.webp", "/media/..%5c..%5c.env"]) {
    const r = await anon.req(p);
    assert(r.status === 404, `${p} → ${r.status}`);
  }
});

// ── Brute force & rate limiting ───────────────────────────────
await test("account locks after repeated failed logins (generic errors)", async () => {
  // other tests also log in from this IP; start from fresh rate-limit buckets so we test the lockout itself
  if (process.env.RESET_RATE_LIMITS) execSync(`${process.env.RESET_RATE_LIMITS} -e "DELETE FROM rate_limits"`);
  const c = new Client();
  const email = env("MANAGER_EMAIL");
  const first = await c.req("/api/admin/auth/login", { method: "POST", body: { email, password: "wrong-password-1" } });
  const unknown = await c.req("/api/admin/auth/login", { method: "POST", body: { email: "nobody@example.test", password: "wrong-password-1" } });
  assert(first.json?.error === unknown.json?.error, "error messages reveal which emails exist");
  try {
    let last;
    for (let i = 0; i < 5; i++) last = await c.req("/api/admin/auth/login", { method: "POST", body: { email, password: "wrong-password-" + i } });
    const locked = await c.req("/api/admin/auth/login", { method: "POST", body: { email, password: env("MANAGER_PASSWORD") } });
    assert(locked.status === 423, `correct password while locked → ${locked.status} (last ${last.status})`);
    assert((await owner.req("/admin/team")).text.includes("Locked"), "lock visible to owner");
  } finally {
    // unlock again so other suites can use the account
    for (let i = 1; i <= 10; i++) await owner.req(`/api/admin/users/${i}`, { method: "PATCH", body: { unlock: true } });
  }
});
await test("public forms are rate-limited", async () => {
  const c = new Client();
  let status = 0;
  for (let i = 0; i < 8; i++) {
    status = (await c.req("/api/preorders", { method: "POST", body: { name: "Rate Tester", email: `rate${i}@example.test`, phone: "9876543210", acceptPrivacy: true, productIds: [] } })).status;
    if (status === 429) break;
  }
  assert(status === 429, `expected 429, got ${status}`);
});

console.log(`\nSecurity tests against ${BASE}\n` + results.join("\n") + `\n\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
