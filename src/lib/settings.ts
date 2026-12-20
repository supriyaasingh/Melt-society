import "server-only";
import { cache } from "react";
import { Prisma } from "@/generated/prisma/client";
import { prisma, isDatabaseConfigured } from "./db";
import { settingsUpdateSchema, type SettingsInput } from "./validation";
import { readOr } from "./safe-read";

export type SiteSettings = SettingsInput;

/**
 * Safe defaults for a pre-launch store: pre-orders open, ordering & payments OFF,
 * no fees or contact details invented — the owner fills those in from /admin/settings.
 */
export const DEFAULT_SETTINGS: SiteSettings = {
  preordersOpen: true,
  ordersEnabled: false,
  codEnabled: false,
  manualPaymentEnabled: false,
  manualPaymentInstructions: "",
  shippingFeePaise: 0,
  freeShippingThresholdPaise: null,
  maxQuantityPerItem: 10,
  announcement: "We're launching in 2027! Join the waitlist & be the first to melt with us.",
  launchDateLabel: "2027",
  businessEmail: "",
  supportPhone: "",
  supportHours: "",
  instagramHandle: "",
};

/** Without a database nothing can be stored, so pre-orders, ordering and payments are all closed. */
const NO_DATABASE_SETTINGS: SiteSettings = {
  ...DEFAULT_SETTINGS,
  preordersOpen: false,
  ordersEnabled: false,
  codEnabled: false,
  manualPaymentEnabled: false,
};

export const getSettings = cache(async (): Promise<SiteSettings> => {
  if (!isDatabaseConfigured()) return NO_DATABASE_SETTINGS;
  // Defaults keep ordering & payments OFF, so a database outage can never enable checkout.
  const rows = await readOr("settings", [] as { key: string; value: unknown }[], () => prisma.siteSetting.findMany());
  const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) if (r.key in DEFAULT_SETTINGS) merged[r.key] = r.value;
  const parsed = settingsUpdateSchema.safeParse(merged);
  return parsed.success ? parsed.data : DEFAULT_SETTINGS;
});

const toJson = (v: unknown) => (v === null ? Prisma.JsonNull : (v as Prisma.InputJsonValue));

export async function saveSettings(input: SiteSettings) {
  await prisma.$transaction(
    Object.entries(input).map(([key, value]) =>
      prisma.siteSetting.upsert({
        where: { key },
        create: { key, value: toJson(value) },
        update: { value: toJson(value) },
      }),
    ),
  );
}

/** Public subset safe to send to the browser. */
export function publicSettings(s: SiteSettings) {
  return {
    preordersOpen: s.preordersOpen,
    ordersEnabled: s.ordersEnabled,
    announcement: s.announcement,
    launchDateLabel: s.launchDateLabel,
    businessEmail: s.businessEmail,
    supportPhone: s.supportPhone,
    supportHours: s.supportHours,
    instagramHandle: s.instagramHandle,
  };
}
export type PublicSettings = ReturnType<typeof publicSettings>;
