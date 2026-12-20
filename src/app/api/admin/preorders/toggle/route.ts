import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { assertSameOrigin, ipHash, readJson, route } from "@/lib/request";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("exportPreorders");
  const { open } = await readJson(req, z.object({ open: z.boolean() }), 100);
  await prisma.siteSetting.upsert({ where: { key: "preordersOpen" }, create: { key: "preordersOpen", value: open }, update: { value: open } });
  await audit(admin.id, open ? "preorders.open" : "preorders.close", "site_setting", "preordersOpen", undefined, ipHash(req));
  return NextResponse.json({ ok: true });
});
