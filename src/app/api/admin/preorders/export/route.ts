import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { ipHash, route } from "@/lib/request";
import { toCsv } from "@/lib/csv";
import { audit } from "@/lib/audit";
import type { Prisma } from "@/generated/prisma/client";

const STATUSES = ["REGISTERED", "CONTACTED", "CONVERTED", "CANCELLED"] as const;

export const GET = route(async (req) => {
  const admin = await requireAdminApi("exportPreorders");
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim().slice(0, 80);
  const productId = Number(sp.get("product")) || undefined;
  const status = STATUSES.find((s) => s === sp.get("status"));
  const where: Prisma.PreorderWhereInput = {
    ...(q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }, { reference: { contains: q } }] } : {}),
    ...(productId ? { items: { some: { productId } } } : {}),
    ...(status ? { status } : {}),
  };
  const rows = await prisma.preorder.findMany({ where, orderBy: { createdAt: "desc" }, take: 20000, include: { items: { include: { product: { select: { name: true } } } } } });
  const csv = toCsv([
    ["Reference", "Name", "Email", "Phone", "City", "Products", "Message", "Marketing consent", "Status", "Registered at"],
    ...rows.map((r) => [r.reference, r.name, r.email, r.phone, r.city, r.items.map((i) => i.product.name).join("; "), r.message, r.marketingConsent ? "yes" : "no", r.status, r.createdAt.toISOString()]),
  ]);
  await audit(admin.id, "preorders.export", "preorder", null, { count: rows.length, q, productId, status }, ipHash(req));
  return new Response("\uFEFF" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="melt-society-preorders-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
