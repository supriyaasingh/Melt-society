/**
 * Creates the FIRST admin (role OWNER) from ADMIN_BOOTSTRAP_EMAIL + ADMIN_PASSWORD,
 * only when no admin account exists at all. It never changes an existing account,
 * so leaving the variables set cannot be used to take over or reset an admin.
 * After your first login: change the password, then delete ADMIN_PASSWORD from your host.
 */
import bcrypt from "bcryptjs";
import { scriptClient } from "../prisma/script-client";

async function main() {
  const email = (process.env.ADMIN_BOOTSTRAP_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  const name = process.env.ADMIN_BOOTSTRAP_NAME || "Owner";
  const prisma = scriptClient();
  try {
    if ((await prisma.adminUser.count()) > 0) {
      console.log("ℹ Admin accounts already exist: bootstrap skipped.");
      return;
    }
    if (!email || !password) {
      console.log("ℹ No admin yet. Set ADMIN_BOOTSTRAP_EMAIL and ADMIN_PASSWORD and redeploy to create the first one.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("ADMIN_BOOTSTRAP_EMAIL is not a valid email");
    if (password.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters");
    await prisma.adminUser.create({ data: { email, name, role: "OWNER", passwordHash: await bcrypt.hash(password, 12) } });
    console.log(`✔ First admin created for ${email}. Log in at /admin, change the password, then remove ADMIN_PASSWORD.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
