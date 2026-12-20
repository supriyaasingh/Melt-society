import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { randomReference } from "@/lib/crypto";
import { getSettings } from "@/lib/settings";
import { assertSameOrigin, enforceRateLimit, HttpError, readJson, route } from "@/lib/request";
import { preorderSchema } from "@/lib/validation";
import { recordServerEvent } from "@/lib/analytics";

/** Pre-order / waitlist registration. Interest only — no payment is taken. */
export const POST = route(async (req) => {
  assertSameOrigin(req);
  await enforceRateLimit(req, "preorder", 5, 3600);
  const input = await readJson(req, preorderSchema, 6000);
  if (input.website) return NextResponse.json({ reference: randomReference("PO") }); // honeypot: pretend success
  const settings = await getSettings();
  if (!settings.preordersOpen) throw new HttpError(409, "Pre-order registrations are closed right now. Please check back soon!");

  const productIds = [...new Set(input.productIds)];
  const valid = productIds.length
    ? await prisma.product.findMany({ where: { id: { in: productIds }, status: "ACTIVE" }, select: { id: true } })
    : [];

  const existing = await prisma.preorder.findFirst({
    where: { email: input.email, status: { in: ["REGISTERED", "CONTACTED"] } },
    select: { id: true, reference: true },
  });

  const user = await prisma.user.upsert({
    where: { email: input.email },
    create: {
      email: input.email,
      name: input.name,
      phone: input.phone,
      marketingConsent: input.marketingConsent,
      consentAt: input.marketingConsent ? new Date() : null,
    },
    update: input.marketingConsent ? { marketingConsent: true, consentAt: new Date() } : {},
  });

  let reference: string;
  if (existing) {
    // Same email again: merge product interests instead of creating duplicates.
    reference = existing.reference;
    for (const p of valid) {
      await prisma.preorderItem.upsert({
        where: { preorderId_productId: { preorderId: existing.id, productId: p.id } },
        create: { preorderId: existing.id, productId: p.id },
        update: {},
      });
    }
  } else {
    reference = randomReference("PO");
    await prisma.preorder.create({
      data: {
        reference,
        userId: user.id,
        name: input.name,
        email: input.email,
        phone: input.phone,
        city: input.city ?? null,
        message: input.message ?? null,
        marketingConsent: input.marketingConsent,
        items: { create: valid.map((p) => ({ productId: p.id })) },
      },
    });
  }
  await recordServerEvent(req, "PREORDER", "/preorder");
  return NextResponse.json({ reference, alreadyRegistered: Boolean(existing) });
});
