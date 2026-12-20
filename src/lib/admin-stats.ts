import "server-only";
import { prisma } from "./db";

/** All analytics are computed from real rows only — empty tables show zeros, never fake numbers. */
export type Range = 7 | 30 | 90;

export function parseRange(v: string | undefined): Range {
  return v === "7" ? 7 : v === "90" ? 90 : 30;
}

const since = (days: number) => new Date(Date.now() - days * 864e5);

export async function overviewStats(days: Range) {
  const from = since(days);
  const [
    pageViews, uniqueVisitors, totalVisitors, sessions, liveNow, preorders, ordersByStatus, revenue, topViewed,
  ] = await Promise.all([
    prisma.websiteEvent.count({ where: { type: "PAGE_VIEW", createdAt: { gte: from } } }),
    prisma.visitorSession.groupBy({ by: ["visitorId"], where: { startedAt: { gte: from } } }).then((r) => r.length),
    prisma.visitorSession.groupBy({ by: ["visitorId"] }).then((r) => r.length),
    prisma.visitorSession.count({ where: { startedAt: { gte: from } } }),
    prisma.visitorSession.count({ where: { lastSeenAt: { gte: new Date(Date.now() - 5 * 60 * 1000) } } }),
    prisma.preorder.count({ where: { createdAt: { gte: from } } }),
    prisma.order.groupBy({ by: ["status"], where: { createdAt: { gte: from } }, _count: { _all: true } }),
    prisma.order.aggregate({ where: { createdAt: { gte: from }, paymentStatus: "PAID" }, _sum: { totalPaise: true } }),
    prisma.websiteEvent.groupBy({
      by: ["productId"],
      where: { type: "PRODUCT_VIEW", productId: { not: null }, createdAt: { gte: from } },
      _count: { _all: true },
      orderBy: { _count: { productId: "desc" } },
      take: 5,
    }),
  ]);
  // Conversion compares like with like: tracked sessions that placed an order ÷ tracked sessions.
  const convertedSessions = await prisma.visitorSession.count({
    where: { startedAt: { gte: from }, events: { some: { type: "ORDER_COMPLETE" } } },
  });
  const byStatus = Object.fromEntries(ordersByStatus.map((o) => [o.status, o._count._all])) as Record<string, number>;
  const totalOrders = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const ids = topViewed.map((t) => t.productId!).filter(Boolean);
  const names = await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } });
  return {
    pageViews,
    uniqueVisitors,
    totalVisitors,
    sessions,
    liveNow,
    preorders,
    totalPreorders: await prisma.preorder.count(),
    totalOrders,
    pending: (byStatus.PENDING ?? 0) + (byStatus.CONFIRMED ?? 0) + (byStatus.PREPARING ?? 0) + (byStatus.SHIPPED ?? 0),
    completed: byStatus.DELIVERED ?? 0,
    cancelled: byStatus.CANCELLED ?? 0,
    revenuePaise: revenue._sum.totalPaise ?? 0,
    conversionRate: sessions > 0 ? convertedSessions / sessions : null,
    topViewed: topViewed.map((t) => ({ name: names.find((n) => n.id === t.productId)?.name ?? "Deleted product", count: t._count._all })),
  };
}

/** Daily series, zero-filled so gaps are honest. */
export async function dailySeries(days: Range) {
  const from = since(days - 1);
  from.setHours(0, 0, 0, 0);
  const [views, visitors, orders] = await Promise.all([
    prisma.$queryRaw<{ d: Date; c: bigint }[]>`SELECT DATE(created_at) d, COUNT(*) c FROM website_events WHERE type = 'PAGE_VIEW' AND created_at >= ${from} GROUP BY DATE(created_at)`,
    prisma.$queryRaw<{ d: Date; c: bigint }[]>`SELECT DATE(started_at) d, COUNT(DISTINCT visitor_id) c FROM visitor_sessions WHERE started_at >= ${from} GROUP BY DATE(started_at)`,
    prisma.$queryRaw<{ d: Date; c: bigint }[]>`SELECT DATE(created_at) d, COUNT(*) c FROM orders WHERE created_at >= ${from} GROUP BY DATE(created_at)`,
  ]);
  const key = (d: Date) => new Date(d).toISOString().slice(0, 10);
  const map = (rows: { d: Date; c: bigint }[]) => new Map(rows.map((r) => [key(r.d), Number(r.c)]));
  const v = map(views), u = map(visitors), o = map(orders);
  const out: { date: string; views: number; visitors: number; orders: number }[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(from.getTime() + i * 864e5);
    const k = key(d);
    out.push({ date: k, views: v.get(k) ?? 0, visitors: u.get(k) ?? 0, orders: o.get(k) ?? 0 });
  }
  return out;
}

export async function breakdowns(days: Range) {
  const from = since(days);
  const [sources, devices, pages, funnel, productViews, preorderInterest] = await Promise.all([
    prisma.visitorSession.groupBy({ by: ["source"], where: { startedAt: { gte: from } }, _count: { _all: true }, orderBy: { _count: { source: "desc" } }, take: 8 }),
    prisma.visitorSession.groupBy({ by: ["deviceType"], where: { startedAt: { gte: from } }, _count: { _all: true } }),
    prisma.websiteEvent.groupBy({ by: ["path"], where: { type: "PAGE_VIEW", createdAt: { gte: from } }, _count: { _all: true }, orderBy: { _count: { path: "desc" } }, take: 8 }),
    prisma.websiteEvent.groupBy({ by: ["type"], where: { createdAt: { gte: from } }, _count: { _all: true } }),
    prisma.websiteEvent.groupBy({ by: ["productId"], where: { type: "PRODUCT_VIEW", productId: { not: null }, createdAt: { gte: from } }, _count: { _all: true }, orderBy: { _count: { productId: "desc" } }, take: 8 }),
    prisma.preorderItem.groupBy({ by: ["productId"], _count: { _all: true }, orderBy: { _count: { productId: "desc" } }, take: 8 }),
  ]);
  const ids = [...new Set([...productViews.map((p) => p.productId!), ...preorderInterest.map((p) => p.productId)])];
  const names = new Map((await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })).map((p) => [p.id, p.name]));
  const f = Object.fromEntries(funnel.map((x) => [x.type, x._count._all])) as Record<string, number>;
  const [ordersPlaced, preordersCount] = await Promise.all([
    prisma.order.count({ where: { createdAt: { gte: from } } }),
    prisma.preorder.count({ where: { createdAt: { gte: from } } }),
  ]);
  return {
    sources: sources.map((s) => ({ label: s.source, value: s._count._all })),
    devices: devices.map((d) => ({ label: d.deviceType.toLowerCase(), value: d._count._all })).sort((a, b) => b.value - a.value),
    pages: pages.map((p) => ({ label: p.path, value: p._count._all })),
    productViews: productViews.map((p) => ({ label: names.get(p.productId!) ?? "Deleted", value: p._count._all })),
    preorderInterest: preorderInterest.map((p) => ({ label: names.get(p.productId) ?? "Deleted", value: p._count._all })),
    funnel: [
      { label: "Product views", value: f.PRODUCT_VIEW ?? 0 },
      { label: "Add to cart", value: f.ADD_TO_CART ?? 0 },
      { label: "Checkout started", value: f.CHECKOUT_START ?? 0 },
      { label: "Orders placed", value: ordersPlaced },
      { label: "Pre-order registrations", value: preordersCount },
    ],
  };
}
