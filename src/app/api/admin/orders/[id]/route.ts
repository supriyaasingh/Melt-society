import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { assertSameOrigin, HttpError, ipHash, readJson, route } from "@/lib/request";
import { id as idSchema, orderUpdateSchema } from "@/lib/validation";
import { restockOrder } from "@/lib/orders";
import { audit } from "@/lib/audit";

export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("updateOrders");
  const id = idSchema.parse((await ctx.params).id);
  const body = await readJson(req, orderUpdateSchema, 500);
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) throw new HttpError(404, "Order not found");
  if (order.status === "CANCELLED" && body.status && body.status !== "CANCELLED") throw new HttpError(409, "Cancelled orders can't be reopened (stock was returned). Create a new order instead.");
  await prisma.order.update({ where: { id }, data: body });
  if (body.status === "CANCELLED" && order.status !== "CANCELLED") await restockOrder(id);
  if (body.paymentStatus) await prisma.payment.updateMany({ where: { orderId: id }, data: { status: body.paymentStatus } });
  await audit(admin.id, "order.update", "order", id, { from: { status: order.status, paymentStatus: order.paymentStatus }, to: body }, ipHash(req));
  return NextResponse.json({ ok: true });
});
