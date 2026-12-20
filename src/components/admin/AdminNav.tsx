"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { can, type Permission, type Role } from "@/lib/permissions";
import { api } from "@/lib/api-client";

const LINKS: { href: string; label: string; icon: string; perm: Permission }[] = [
  { href: "/admin", label: "Overview", icon: "◎", perm: "viewDashboard" },
  { href: "/admin/analytics", label: "Analytics", icon: "↗", perm: "viewAnalytics" },
  { href: "/admin/orders", label: "Orders", icon: "▤", perm: "viewOrders" },
  { href: "/admin/preorders", label: "Pre-orders", icon: "♡", perm: "viewPreorders" },
  { href: "/admin/products", label: "Products", icon: "●", perm: "manageProducts" },
  { href: "/admin/reviews", label: "Reviews", icon: "★", perm: "manageReviews" },
  { href: "/admin/messages", label: "Messages", icon: "✉", perm: "manageMessages" },
  { href: "/admin/founders", label: "Founders", icon: "☺", perm: "manageFounders" },
  { href: "/admin/settings", label: "Settings", icon: "⚙", perm: "manageSettings" },
  { href: "/admin/team", label: "Team & access", icon: "⚿", perm: "manageAdmins" },
  { href: "/admin/audit", label: "Audit log", icon: "≡", perm: "viewAudit" },
];

export function AdminNav({ admin }: { admin: { name: string; email: string; role: Role } }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const active = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  return (
    <>
      <div className="flex items-center justify-between bg-cocoa px-4 py-3 text-cream lg:hidden">
        <span className="font-display text-lg font-semibold">Melt Society · Admin</span>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="rounded-lg px-3 py-1 ring-1 ring-cream/30">Menu</button>
      </div>
      <aside className={`${open ? "block" : "hidden"} bg-cocoa text-cream lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0`}>
        <div className="flex h-full flex-col p-5">
          <Link href="/admin" className="hidden font-display text-xl font-semibold lg:block">The Melt Society<span className="block text-xs font-sans font-normal uppercase tracking-[0.3em] text-berry">Admin</span></Link>
          <nav className="mt-6 space-y-1" aria-label="Admin">
            {LINKS.filter((l) => can(admin.role, l.perm)).map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={active(l.href) ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${active(l.href) ? "bg-berry text-cocoa font-semibold" : "text-cream/80 hover:bg-cream/10"}`}>
                <span className="w-4 text-center" aria-hidden="true">{l.icon}</span>{l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto border-t border-cream/10 pt-4 text-sm">
            <p className="font-semibold">{admin.name}</p>
            <p className="truncate text-xs text-cream/60">{admin.email} · {admin.role}</p>
            <div className="mt-3 flex gap-2">
              <Link href="/admin/account" className="rounded-lg px-2 py-1 text-xs ring-1 ring-cream/20 hover:bg-cream/10">Password</Link>
              <Link href="/" className="rounded-lg px-2 py-1 text-xs ring-1 ring-cream/20 hover:bg-cream/10">View site</Link>
              <button className="rounded-lg px-2 py-1 text-xs ring-1 ring-cream/20 hover:bg-cream/10" onClick={async () => { await api("/api/admin/auth/logout", { method: "POST", body: {} }); router.replace("/admin/login"); router.refresh(); }}>Log out</button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
