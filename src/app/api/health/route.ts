import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Public setup status. Reports only coarse states and whether settings are present,
 * never their values or error details.
 */
export async function GET() {
  let database: "not_configured" | "unreachable" | "not_set_up" | "ok" = "not_configured";
  if (process.env.DATABASE_URL) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      try {
        await prisma.productCategory.count();
        database = "ok";
      } catch {
        database = "not_set_up";
      }
    } catch {
      database = "unreachable";
    }
  }
  const body = {
    database,
    appSecret: (process.env.APP_SECRET?.length ?? 0) >= 32,
    siteUrl: Boolean(process.env.SITE_URL),
    payments: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  };
  return Response.json(body, { status: database === "ok" ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
