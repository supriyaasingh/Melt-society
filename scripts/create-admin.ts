/**
 * Create (or reset) an admin account.
 *   npm run admin:create -- --email you@example.com --name "Supriya" --role OWNER
 * The password is read from ADMIN_PASSWORD if set, otherwise a strong random one is
 * generated and printed ONCE. Nothing is hardcoded or written to disk.
 */
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { scriptClient } from "../prisma/script-client";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const email = (arg("email") || process.env.ADMIN_BOOTSTRAP_EMAIL || "").trim().toLowerCase();
  const name = arg("name") || process.env.ADMIN_BOOTSTRAP_NAME || "Admin";
  const role = (arg("role") || "OWNER").toUpperCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Pass a valid --email");
  if (!["OWNER", "MANAGER", "STAFF"].includes(role)) throw new Error("--role must be OWNER, MANAGER or STAFF");

  let password = process.env.ADMIN_PASSWORD;
  const generated = !password;
  if (!password) password = randomBytes(12).toString("base64url") + "Aa1";
  if (password.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters");

  const prisma = scriptClient();
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.adminUser.upsert({
    where: { email },
    create: { email, name, role: role as "OWNER", passwordHash },
    update: { passwordHash, role: role as "OWNER", isActive: true, failedLoginAttempts: 0, lockedUntil: null, passwordChangedAt: new Date() },
  });
  await prisma.$disconnect();
  console.log(`✔ Admin ${email} (${role}) ready.`);
  if (generated) console.log(`  Temporary password (shown once — change it after first login): ${password}`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
