import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { assertSameOrigin, ipHash, readJson, route } from "@/lib/request";
import { settingsUpdateSchema } from "@/lib/validation";
import { getSettings, saveSettings } from "@/lib/settings";
import { audit } from "@/lib/audit";

export const PUT = route(async (req) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("manageSettings");
  const input = await readJson(req, settingsUpdateSchema, 8000);
  const before = await getSettings();
  await saveSettings(input);
  const changed = Object.keys(input).filter((k) => JSON.stringify(input[k as keyof typeof input]) !== JSON.stringify(before[k as keyof typeof before]));
  await audit(admin.id, "settings.update", "site_setting", null, { changed }, ipHash(req));
  return NextResponse.json({ ok: true });
});
