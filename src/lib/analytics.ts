import "server-only";
import type { z } from "zod";
import { prisma } from "./db";
import { classifyDevice, classifySource, isBot } from "./analytics-utils";
import type { analyticsEventSchema } from "./validation";
import type { EventType } from "@/generated/prisma/client";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function ensureSession(req: Request, sessionId: string, visitorId: string, path: string, referrer?: string, utm?: string) {
  const host = (() => {
    try {
      return new URL(process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost").hostname;
    } catch {
      return undefined;
    }
  })();
  // Idempotent: concurrent first events for the same session must not collide.
  await prisma.visitorSession.createMany({
    data: [
      {
        id: sessionId,
        visitorId,
        deviceType: classifyDevice(req.headers.get("user-agent")),
        source: classifySource(referrer, utm, host),
        landingPath: path.slice(0, 255),
      },
    ],
    skipDuplicates: true,
  });
  const s = await prisma.visitorSession.findUnique({ where: { id: sessionId }, select: { visitorId: true } });
  if (!s || s.visitorId !== visitorId) return false; // don't let a client write into another visitor's session
  await prisma.visitorSession.update({ where: { id: sessionId }, data: { lastSeenAt: new Date() } });
  return true;
}

export async function recordClientEvent(req: Request, ev: z.infer<typeof analyticsEventSchema>) {
  if (isBot(req.headers.get("user-agent"))) return;
  const ok = await ensureSession(req, ev.sessionId, ev.visitorId, ev.path, ev.referrer, ev.utmSource);
  if (!ok) return;
  let productId: number | null = null;
  if (ev.productId) {
    const p = await prisma.product.findUnique({ where: { id: ev.productId }, select: { id: true } });
    productId = p?.id ?? null;
  }
  await prisma.websiteEvent.create({ data: { sessionId: ev.sessionId, type: ev.type, path: ev.path.split("?")[0].slice(0, 255), productId } });
}

/**
 * Server-confirmed events (order placed, pre-order registered). Only linked to a visitor
 * session when the browser sent analytics IDs, which it does only with consent.
 */
export async function recordServerEvent(req: Request, type: EventType, path: string) {
  try {
    const sid = req.headers.get("x-ms-sid") || "";
    const vid = req.headers.get("x-ms-vid") || "";
    if (!UUID.test(sid) || !UUID.test(vid) || isBot(req.headers.get("user-agent"))) return;
    if (!(await ensureSession(req, sid, vid, path))) return;
    await prisma.websiteEvent.create({ data: { sessionId: sid, type, path } });
  } catch (e) {
    console.error("[analytics] server event failed", e);
  }
}
