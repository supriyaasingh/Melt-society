"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";

type U = { id: number; name: string; email: string; role: string; isActive: boolean; lastLoginAt: string | null; locked: boolean };

export function TeamManager({ users, meId }: { users: U[]; meId: number }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const patch = async (id: number, body: object) => {
    try { await api(`/api/admin/users/${id}`, { method: "PATCH", body }); router.refresh(); }
    catch (e) { setMsg({ t: e instanceof ApiError ? e.message : "Failed", ok: false }); }
  };
  return (
    <div className="space-y-5">
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-cocoa/10">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="bg-cocoa/5 text-left text-xs uppercase text-cocoa/60"><tr><th className="p-3">Name</th><th>Role</th><th>Status</th><th>Last login</th><th /></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id} className="border-t border-cocoa/5">
              <td className="p-3">{u.name}<div className="text-xs text-cocoa/50">{u.email}</div></td>
              <td><select disabled={u.id === meId} value={u.role} onChange={(e) => patch(u.id, { role: e.target.value })} className="rounded-lg border border-cocoa/15 px-2 py-1" aria-label={`Role for ${u.name}`}>{["OWNER", "MANAGER", "STAFF"].map((r) => <option key={r}>{r}</option>)}</select></td>
              <td>{u.isActive ? (u.locked ? "Locked (failed logins)" : "Active") : "Disabled"}</td>
              <td className="text-cocoa/60">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("en-IN") : "Never"}</td>
              <td className="space-x-3 text-right pr-3">
                {u.locked && <button className="underline" onClick={() => patch(u.id, { unlock: true })}>Unlock</button>}
                {u.id !== meId && <button className="text-rose-700 underline" onClick={() => patch(u.id, { isActive: !u.isActive })}>{u.isActive ? "Disable" : "Enable"}</button>}
              </td>
            </tr>))}</tbody>
        </table>
      </div>
      <form className="grid gap-3 rounded-2xl bg-white p-5 ring-1 ring-cocoa/10 sm:grid-cols-5 sm:items-end" onSubmit={async (e) => {
        e.preventDefault(); setMsg(null);
        const form = e.currentTarget; const fd = new FormData(form);
        try { await api("/api/admin/users", { body: Object.fromEntries(fd) }); form.reset(); setMsg({ t: "Team member added ✓ — share the password with them securely (not by email/chat).", ok: true }); router.refresh(); }
        catch (x) { setMsg({ t: x instanceof ApiError ? Object.values(x.fields ?? {})[0] ?? x.message : "Failed", ok: false }); }
      }}>
        <h2 className="font-display text-lg font-semibold sm:col-span-5">Add team member</h2>
        <label className="text-sm">Name<input name="name" className="input !py-2" required /></label>
        <label className="text-sm">Email<input name="email" type="email" className="input !py-2" required /></label>
        <label className="text-sm">Role<select name="role" className="input !py-2" defaultValue="STAFF"><option>STAFF</option><option>MANAGER</option><option>OWNER</option></select></label>
        <label className="text-sm">Temporary password<input name="password" type="password" autoComplete="new-password" className="input !py-2" required minLength={12} /></label>
        <button className="btn-cocoa !py-2.5">Add</button>
      </form>
      {msg && <p className={`text-sm font-semibold ${msg.ok ? "text-emerald-700" : "text-rose-700"}`} role="status">{msg.t}</p>}
    </div>
  );
}
