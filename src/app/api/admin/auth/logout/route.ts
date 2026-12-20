import { NextResponse } from "next/server";
import { destroySession, getAdmin } from "@/lib/auth";
import { assertSameOrigin, ipHash, route } from "@/lib/request";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  const admin = await getAdmin();
  await destroySession();
  if (admin) await audit(admin.id, "logout", "admin_user", admin.id, undefined, ipHash(req));
  return NextResponse.json({ ok: true });
});
