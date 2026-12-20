import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { assertSameOrigin, enforceRateLimit, readJson, route } from "@/lib/request";
import { contactSchema } from "@/lib/validation";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  await enforceRateLimit(req, "contact", 5, 3600);
  const input = await readJson(req, contactSchema, 10_000);
  if (input.website) return NextResponse.json({ ok: true }); // honeypot
  await prisma.contactMessage.create({
    data: {
      type: input.type,
      name: input.name,
      email: input.email,
      phone: input.phone ?? null,
      company: input.company ?? null,
      subject: input.subject,
      message: input.message,
    },
  });
  return NextResponse.json({ ok: true });
});
