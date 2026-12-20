import { NextResponse } from "next/server";
import { assertSameOrigin, enforceRateLimit, readJson, route } from "@/lib/request";
import { analyticsEventSchema } from "@/lib/validation";
import { recordClientEvent } from "@/lib/analytics";

/** First-party, consent-based analytics endpoint. Stores no IPs or personal data. */
export const POST = route(async (req) => {
  assertSameOrigin(req);
  await enforceRateLimit(req, "analytics", 120, 60);
  const ev = await readJson(req, analyticsEventSchema, 2000);
  await recordClientEvent(req, ev);
  return new NextResponse(null, { status: 204 });
});
