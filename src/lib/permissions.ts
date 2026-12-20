/** Role-based access control. Shared by server code and admin UI (for hiding links). */
export type Role = "OWNER" | "MANAGER" | "STAFF";

export const PERMISSIONS = {
  viewDashboard: ["OWNER", "MANAGER", "STAFF"],
  viewAnalytics: ["OWNER", "MANAGER"],
  manageProducts: ["OWNER", "MANAGER"],
  viewOrders: ["OWNER", "MANAGER", "STAFF"],
  updateOrders: ["OWNER", "MANAGER", "STAFF"],
  viewPreorders: ["OWNER", "MANAGER", "STAFF"],
  updatePreorders: ["OWNER", "MANAGER", "STAFF"],
  exportPreorders: ["OWNER", "MANAGER"],
  manageFounders: ["OWNER", "MANAGER"],
  viewFounderPrivate: ["OWNER"],
  manageMessages: ["OWNER", "MANAGER", "STAFF"],
  manageReviews: ["OWNER", "MANAGER"],
  manageSettings: ["OWNER"],
  manageAdmins: ["OWNER"],
  viewAudit: ["OWNER"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}
