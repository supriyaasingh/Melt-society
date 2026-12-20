import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "./db";

export async function audit(
  adminUserId: number | null,
  action: string,
  entityType: string,
  entityId?: string | number | null,
  details?: Record<string, unknown>,
  ipHash?: string,
) {
  try {
    await prisma.auditLog.create({
      data: {
        adminUserId,
        action,
        entityType,
        entityId: entityId == null ? null : String(entityId),
        details: details ? (details as Prisma.InputJsonValue) : undefined,
        ipHash,
      },
    });
  } catch (e) {
    console.error("[audit] failed to write audit log", e);
  }
}
