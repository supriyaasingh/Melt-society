#!/usr/bin/env node
/**
 * Browser end-to-end tests (Playwright) against a running server with demo data.
 *   BASE_URL=http://localhost:3100 OWNER_EMAIL=… OWNER_PASSWORD=… STAFF_EMAIL=… STAFF_PASSWORD=… node tests/e2e/run.mjs
 * Screenshots go to tests/e2e/screenshots/ (git-ignored). Any console error (incl. CSP violations) fails the run.
 */
import { createRequire } from "node:module";
// Loaded via require so a globally installed Playwright also works (npm i -D playwright && npx playwright install chromium).
const { chromium, devices } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";
import { execSync } from "node:child_process";

const BASE = process.env.BASE_URL || "http://localhost:3100";
const SHOTS = new URL("./screenshots/", import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });
if (process.env.RESET_RATE_LIMITS) execSync(`${process.env.RESET_RATE_LIMITS} -e "DELETE FROM rate_limits"`);

const browser = await chromium.launch();
let pass = 0, fail = 0;
const out = [];
const consoleErrors = [];

async function newPage(opts = {}, consent = "essential") {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  if (consent) await ctx.addInitScript((c) => localStorage.setItem("ms_consent", c), consent);
  const page = await ctx.newPage();
  // "Failed to load resource" for intentional 401/404 checks is expected; everything else (incl. CSP) is a failure.
  page.on("console", (m) => m.type() === "error" && !/status of (401|404|422|423)/.test(m.text()) && consoleErrors.push(`${page.url()}: ${m.text()}`));
  page.on("pageerror", (e) => consoleErrors.push(`${page.url()}: ${e.message}`));
  return page;
}
async function test(name, fn) {
  const t = Date.now();
  try {
    await fn();
    pass++;
    out.push(`  ✔ ${name} (${Date.now() - t}ms)`);
  } catch (e) {
    fail++;
    out.push(`  ✘ ${name}\n      → ${e.message.split("\n")[0]}`);
  }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

// ── Customer flows ────────────────────────────────────────────
await test("home: hero, categories, founders section render", async () => {
  const p = await newPage();
  const res = await p.goto(BASE + "/");
  assert(res.status() === 200, "status");
  await p.getByRole("heading", { name: /Warning:/ }).waitFor();
  await p.getByRole("link", { name: /Explore the good stuff/i }).first().waitFor();
  await p.getByRole("heading", { name: /Four Friends/ }).scrollIntoViewIfNeeded();
  for (const n of ["Supriya", "Preeti", "Anushree", "Joylin"]) await p.getByRole("heading", { name: n }).first().waitFor();
  await p.waitForTimeout(800);
  await p.screenshot({ path: SHOTS + "desktop-home.png" });
  await p.context().close();
});

await test("cookie banner appears and stores the choice", async () => {
  const p = await newPage({}, null);
  await p.goto(BASE + "/");
  await p.getByRole("button", { name: "Essential only" }).click();
  assert((await p.evaluate(() => localStorage.getItem("ms_consent"))) === "essential", "consent not stored");
  assert(!(await p.getByRole("dialog", { name: "Cookie preferences" }).isVisible()), "banner still visible");
  await p.context().close();
});

await test("navigation links work", async () => {
  const p = await newPage();
  await p.goto(BASE + "/");
  for (const [name, path] of [["Our Story", "/about"], ["Products", "/shop"], ["Pre-Order", "/preorder"], ["Contact", "/contact"]]) {
    await p.getByRole("navigation", { name: "Main" }).getByRole("link", { name }).click();
    await p.waitForURL("**" + path);
  }
  await p.context().close();
});

await test("shop: search, category filter and sort", async () => {
  const p = await newPage();
  await p.goto(BASE + "/shop?q=mocha");
  await p.getByRole("heading", { name: "Midnight Mocha" }).waitFor();
  assert((await p.locator("article").count()) === 1, "search should return 1 product");
  await p.goto(BASE + "/shop");
  await p.getByRole("navigation", { name: "Categories" }).getByRole("link", { name: "Dark Chocolate Creations" }).click();
  await p.waitForURL(/category=dark-chocolate-creations/);
  assert((await p.locator("article").count()) === 2, "dark category should have 2");
  await p.goto(BASE + "/shop?sort=price-desc");
  const first = await p.locator("article h3").first().textContent();
  assert(first?.includes("Melt Box"), `most expensive first, got ${first}`);
  await p.screenshot({ path: SHOTS + "desktop-shop.png", fullPage: false });
  await p.context().close();
});

await test("quick view + flavour selection + add to cart (animated cart)", async () => {
  const p = await newPage();
  await p.goto(BASE + "/shop");
  await p.getByRole("button", { name: "Quick view" }).first().click();
  const dialog = p.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: /Marshmallow Surprise/ }).click();
  await dialog.getByRole("button", { name: "Add to cart" }).click();
  await p.getByRole("dialog", { name: "Your cart" }).waitFor();
  await p.getByText("Marshmallow Surprise").first().waitFor();
  await p.waitForTimeout(600); // let the slide-in finish
  await p.screenshot({ path: SHOTS + "desktop-cart-drawer.png" });
  await p.context().close();
});

let orderUrl = "";
await test("product page → cart → checkout validation → COD order → confirmation", async () => {
  const p = await newPage();
  await p.goto(BASE + "/shop/midnight-mocha");
  await p.getByRole("heading", { name: "Midnight Mocha" }).waitFor();
  await p.getByText("How to melt it").waitFor();
  await p.getByRole("button", { name: "Caramel Latte" }).click();
  await p.getByRole("button", { name: "Increase quantity" }).click();
  await p.getByRole("button", { name: "Add to cart" }).click();
  await p.getByRole("dialog", { name: "Your cart" }).waitFor();
  await p.getByRole("link", { name: "View full cart" }).click();
  await p.waitForURL("**/cart");
  await p.getByRole("main").getByText("Caramel Latte").first().waitFor();
  const qty = p.getByLabel(/Quantity for Midnight Mocha/);
  assert((await qty.inputValue()) === "2", "qty should be 2");
  await qty.selectOption("3");
  await p.waitForFunction(() => document.body.innerText.includes("₹687"));
  await p.getByRole("link", { name: /Checkout/ }).last().click();
  await p.waitForURL("**/checkout");
  await p.getByRole("button", { name: "Place order" }).click();
  await p.getByText("Name must be at least 2 characters").or(p.getByText("Name is required")).first().waitFor();
  await p.getByText("Enter a valid 10-digit Indian mobile number").waitFor();
  await p.getByLabel("Full name").fill("Riya Sharma");
  await p.getByLabel("Phone").fill("98765 43210");
  await p.getByLabel("Email").fill("riya@example.test");
  await p.getByLabel("Address", { exact: true }).fill("21 Hill Road, Bandra West");
  await p.getByLabel("City").fill("Mumbai");
  await p.getByLabel("State").selectOption("Maharashtra");
  await p.getByLabel("PIN code").fill("400050");
  await p.getByRole("checkbox").first().check();
  await p.screenshot({ path: SHOTS + "desktop-checkout.png", fullPage: true });
  await p.getByRole("button", { name: "Place order" }).click();
  await p.waitForURL(/\/order\/MS-[A-Z2-9]{7}\?t=/);
  await p.getByRole("heading", { name: "Order received!" }).waitFor();
  await p.getByText("₹687").first().waitFor();
  orderUrl = p.url();
  await p.screenshot({ path: SHOTS + "desktop-order-confirmation.png" });
  await p.context().close();
});

await test("pre-order registration with product interest", async () => {
  const p = await newPage();
  await p.goto(BASE + "/preorder");
  await p.getByText("Pre-orders open").waitFor();
  await p.getByRole("button", { name: /Strawberry Crush Bomb/ }).click();
  await p.getByRole("button", { name: /The Melt Box/ }).click();
  await p.getByLabel("Name").fill("Kabir Mehta");
  await p.getByLabel("Phone").fill("9123456789");
  await p.getByLabel("Email").fill("kabir@example.test");
  await p.getByRole("button", { name: /Join the waitlist/ }).click();
  await p.getByText("Please agree to the privacy policy").waitFor();
  await p.getByRole("checkbox").first().check();
  await p.getByRole("button", { name: /Join the waitlist/ }).click();
  await p.getByRole("heading", { name: /You're on the list/ }).waitFor();
  await p.getByText(/PO-[A-Z2-9]{7}/).waitFor();
  await p.context().close();
});

await test("contact form (business enquiry)", async () => {
  const p = await newPage();
  await p.goto(BASE + "/contact");
  await p.getByRole("button", { name: "Business enquiry" }).click();
  await p.getByLabel("Name").fill("Neha Corp");
  await p.getByLabel("Email").fill("neha@example.test");
  await p.getByLabel("Company (optional)").fill("Gifting Co");
  await p.getByLabel("Subject").fill("Corporate Diwali gifting");
  await p.getByLabel("Message", { exact: true }).fill("We would love 200 gift boxes for our team.");
  await p.getByRole("checkbox").check();
  await p.getByRole("button", { name: "Send message" }).click();
  await p.getByText("Message received!").waitFor();
  await p.context().close();
});

await test("review submission goes to moderation", async () => {
  const p = await newPage();
  await p.goto(BASE + "/shop/the-classic-melt");
  await p.getByLabel("Name").fill("Tara");
  await p.getByLabel("Your review").fill("Absolutely melted my heart, ten out of ten.");
  await p.getByRole("button", { name: "Submit review" }).click();
  await p.getByText(/Your review will appear once/).waitFor();
  await p.context().close();
});

await test("analytics events recorded only with consent", async () => {
  const before = Number(execSync(`mysql -uroot melt_society -N -e "SELECT COUNT(*) FROM website_events"`).toString());
  const p = await newPage({}, "essential");
  await p.goto(BASE + "/shop");
  await p.waitForTimeout(800);
  const mid = Number(execSync(`mysql -uroot melt_society -N -e "SELECT COUNT(*) FROM website_events"`).toString());
  assert(mid === before, "events recorded without consent");
  const q = await newPage({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1" }, "analytics");
  await q.goto(BASE + "/shop/the-dark-side?utm_source=instagram");
  await q.waitForTimeout(1200);
  const after = Number(execSync(`mysql -uroot melt_society -N -e "SELECT COUNT(*) FROM website_events"`).toString());
  assert(after >= before + 2, `expected page+product view events, got ${after - before}`);
  await p.context().close();
  await q.context().close();
});

await test("404 page for unknown products", async () => {
  const p = await newPage();
  const r = await p.goto(BASE + "/shop/does-not-exist");
  assert(r.status() === 404, `status ${r.status()}`);
  await p.getByText("This page melted away.").waitFor();
  await p.context().close();
});

// ── Admin ─────────────────────────────────────────────────────
async function adminLogin(email, password) {
  const p = await newPage();
  await p.goto(BASE + "/admin");
  await p.waitForURL("**/admin/login");
  await p.getByLabel("Email").fill(email);
  await p.getByLabel("Password").fill(password);
  await p.getByRole("button", { name: "Sign in" }).click();
  await p.waitForURL(BASE + "/admin");
  return p;
}

await test("admin: wrong password shows generic error", async () => {
  const p = await newPage();
  await p.goto(BASE + "/admin/login");
  await p.getByLabel("Email").fill(process.env.OWNER_EMAIL);
  await p.getByLabel("Password").fill("definitely-wrong");
  await p.getByRole("button", { name: "Sign in" }).click();
  await p.getByText("Incorrect email or password").waitFor();
  await p.context().close();
  execSync(`mysql -uroot melt_society -e "UPDATE admin_users SET failed_login_attempts=0"`);
});

await test("admin: overview, analytics, order management, pre-orders, products, settings", async () => {
  const p = await adminLogin(process.env.OWNER_EMAIL, process.env.OWNER_PASSWORD);
  await p.getByRole("heading", { name: /Hello/ }).waitFor();
  await p.screenshot({ path: SHOTS + "admin-overview.png", fullPage: true });

  await p.getByRole("link", { name: "Analytics" }).click();
  await p.getByRole("heading", { name: "Traffic sources" }).waitFor();
  await p.getByText("instagram").first().waitFor();
  await p.screenshot({ path: SHOTS + "admin-analytics.png", fullPage: true });

  await p.getByRole("link", { name: "Orders", exact: true }).click();
  await p.getByText("Riya Sharma").first().waitFor();
  await p.getByRole("link", { name: /^MS-/ }).first().click();
  await p.getByRole("heading", { name: /^MS-/ }).waitFor();
  await p.getByLabel("Order status").selectOption("CONFIRMED");
  await p.waitForTimeout(800);
  await p.reload();
  assert((await p.getByLabel("Order status").inputValue()) === "CONFIRMED", "status not saved");

  await p.getByRole("link", { name: "Pre-orders" }).click();
  await p.getByText("kabir@example.test").waitFor();
  await p.getByRole("textbox").first().fill("kabir");
  await p.getByRole("button", { name: "Filter" }).click();
  await p.waitForURL(/q=kabir/);
  const [download] = await Promise.all([p.waitForEvent("download"), p.getByRole("link", { name: "Export CSV" }).click()]);
  const csv = await (await download.createReadStream()).toArray().then((c) => Buffer.concat(c).toString());
  assert(csv.includes("kabir@example.test") && csv.includes("Strawberry Crush Bomb"), "CSV content");
  await p.screenshot({ path: SHOTS + "admin-preorders.png", fullPage: true });

  await p.getByRole("link", { name: "Products" }).click();
  await p.getByRole("link", { name: "The Dark Side" }).click();
  await p.getByLabel("Base price (₹)").fill("329");
  await p.getByLabel("Ingredients (comma separated, in order)").fill("Dark chocolate, Cocoa butter");
  await p.getByLabel("Allergens (comma separated)").fill("Milk, Soy");
  await p.getByRole("button", { name: "Save changes" }).click();
  await p.getByText("Saved ✓").waitFor();
  await p.screenshot({ path: SHOTS + "admin-product-edit.png", fullPage: true });
  const pub = await newPage();
  await pub.goto(BASE + "/shop/the-dark-side");
  await pub.getByText("₹329").first().waitFor();
  await pub.getByText("Ingredients").click();
  await pub.getByText("Dark chocolate, Cocoa butter, Milk, Soy.").waitFor();
  await pub.context().close();

  await p.getByRole("link", { name: "Reviews" }).click();
  await p.getByLabel("Review status").first().selectOption("APPROVED");
  await p.waitForTimeout(600);

  await p.getByRole("link", { name: "Founders" }).click();
  await p.getByText("Private — owners only").first().waitFor();
  await p.screenshot({ path: SHOTS + "admin-founders.png", fullPage: true });

  await p.getByRole("link", { name: "Settings" }).click();
  await p.getByText("Online payments (Razorpay): not configured").waitFor();
  await p.getByRole("link", { name: "Audit log" }).click();
  await p.getByText("order.update").first().waitFor();
  await p.getByRole("button", { name: "Log out" }).click();
  await p.waitForURL("**/admin/login");
  await p.goto(BASE + "/admin");
  await p.waitForURL("**/admin/login");
  await p.context().close();
});

await test("admin: pre-order toggle closes the public form", async () => {
  const p = await adminLogin(process.env.OWNER_EMAIL, process.env.OWNER_PASSWORD);
  await p.goto(BASE + "/admin/preorders");
  p.once("dialog", (d) => d.accept());
  await p.getByRole("switch").click();
  await p.getByText(/Pre-orders CLOSED/).waitFor();
  const pub = await newPage();
  await pub.goto(BASE + "/preorder");
  await pub.getByText("Registrations are paused.").waitFor();
  p.once("dialog", (d) => d.accept());
  await p.getByRole("switch").click();
  await p.getByText(/Pre-orders OPEN/).waitFor();
  await pub.context().close();
  await p.context().close();
});

await test("admin: staff sees a reduced menu and is blocked from settings", async () => {
  const p = await adminLogin(process.env.STAFF_EMAIL, process.env.STAFF_PASSWORD);
  const nav = p.getByRole("navigation", { name: "Admin" });
  assert(!(await nav.getByRole("link", { name: "Settings" }).count()), "staff sees settings link");
  assert(!(await nav.getByRole("link", { name: "Products" }).count()), "staff sees products link");
  await p.goto(BASE + "/admin/settings");
  await p.getByText("You don't have permission").waitFor();
  await p.context().close();
});

// ── Responsive ────────────────────────────────────────────────
const DEVICES = { "iphone-13": devices["iPhone 13"], "pixel-7": devices["Pixel 7"], "galaxy-s9": devices["Galaxy S9+"], "ipad-mini": devices["iPad Mini"], "laptop-1280": { viewport: { width: 1280, height: 800 } } };
for (const [name, dev] of Object.entries(DEVICES)) {
  await test(`responsive: ${name} — no horizontal overflow, menu works`, async () => {
    const p = await newPage(dev);
    for (const path of ["/", "/shop", "/shop/the-classic-melt", "/about", "/preorder", "/checkout", "/admin/login"]) {
      await p.goto(BASE + path);
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert(overflow <= 1, `${path} overflows by ${overflow}px`);
    }
    await p.goto(BASE + "/");
    await p.waitForTimeout(3600);
    await p.screenshot({ path: SHOTS + `${name}-home.png` });
    if ((dev.viewport?.width ?? 1440) < 1024) {
      await p.getByRole("button", { name: "Open menu" }).click();
      await p.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "Pre-Order" }).click();
      await p.waitForURL("**/preorder");
    }
    await p.goto(BASE + "/about");
    await p.getByRole("heading", { name: /Four Friends/ }).scrollIntoViewIfNeeded();
    await p.waitForTimeout(900);
    await p.screenshot({ path: SHOTS + `${name}-founders.png` });
    await p.context().close();
  });
}

// ── Performance smoke (lab numbers, local machine) ───────────
await test("performance: mobile LCP/CLS and payload on home", async () => {
  const p = await newPage(devices["Pixel 7"]);
  const client = await p.context().newCDPSession(p);
  await client.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await p.addInitScript(() => {
    window.__lcp = 0; window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  });
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await p.waitForTimeout(3000);
  const m = await p.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(3), bytes: performance.getEntriesByType("resource").reduce((s, r) => s + (r.transferSize || 0), 0) + (performance.getEntriesByType("navigation")[0]?.transferSize || 0) }));
  out.push(`      slow-4G + 4x CPU: LCP ${m.lcp} ms · CLS ${m.cls} · transfer ${(m.bytes / 1024).toFixed(0)} KB`);
  assert(m.lcp < 4000, `LCP ${m.lcp}ms`);
  assert(m.cls < 0.1, `CLS ${m.cls}`);
  await p.context().close();
});

await browser.close();
if (consoleErrors.length) {
  fail++;
  out.push("  ✘ browser console errors (incl. CSP violations):\n" + [...new Set(consoleErrors)].slice(0, 15).map((e) => "      " + e).join("\n"));
} else out.push("  ✔ no browser console errors or CSP violations across all flows");
console.log(`\nE2E tests against ${BASE}\n` + out.join("\n") + `\n\n${pass} passed, ${fail} failed\nScreenshots: ${SHOTS}`);
process.exit(fail ? 1 : 0);
