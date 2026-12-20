import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { assertSameOrigin, ipHash, readJson, route } from "@/lib/request";
import { productInputSchema } from "@/lib/validation";
import { saveProduct } from "@/lib/admin-products";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("manageProducts");
  const input = await readJson(req, productInputSchema, 64_000);
  const p = await saveProduct(input);
  await audit(admin.id, "product.create", "product", p.id, { name: p.name }, ipHash(req));
  return NextResponse.json({ id: p.id });
});
