"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api, ApiError } from "@/lib/api-client";

type F = { id: number; slug: string; name: string; roleTitle: string; bio: string; funFact: string | null; favourite: string | null; photoUrl: string | null; isVisible: boolean; sortOrder: number; phone: string | null; privateEmail: string | null };

export function FounderEditor({ founder, showPrivate }: { founder: F; showPrivate: boolean }) {
  const router = useRouter();
  const [f, setF] = useState(founder);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (k: keyof F, v: unknown) => setF((s) => ({ ...s, [k]: v }));
  const save = async () => {
    setMsg(null); setFields({});
    try {
      await api(`/api/admin/founders/${f.id}`, { method: "PATCH", body: { name: f.name, roleTitle: f.roleTitle, bio: f.bio, funFact: f.funFact ?? "", favourite: f.favourite ?? "", isVisible: f.isVisible, sortOrder: f.sortOrder, ...(showPrivate ? { phone: f.phone ?? "", privateEmail: f.privateEmail ?? "" } : {}) } });
      setMsg({ t: "Saved ✓", ok: true }); router.refresh();
    } catch (e) { setMsg({ t: e instanceof ApiError ? e.message : "Failed", ok: false }); if (e instanceof ApiError) setFields(e.fields ?? {}); }
  };
  const upload = async (file: File) => {
    const fd = new FormData(); fd.append("file", file);
    const r = await fetch(`/api/admin/founders/${f.id}/photo`, { method: "POST", body: fd });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg({ t: d.error ?? "Upload failed", ok: false });
    set("photoUrl", d.url); router.refresh();
  };
  const inp = "input !py-2";
  return (
    <section className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-cocoa/10">
      <div className="flex items-center gap-4">
        <div className="relative h-20 w-20 overflow-hidden rounded-full bg-cream">{f.photoUrl && <Image src={f.photoUrl} alt={f.name} fill sizes="80px" className="object-cover" unoptimized={f.photoUrl.startsWith("/media/")} />}</div>
        <div>
          <p className="font-display text-2xl font-semibold">{f.name}</p>
          <button type="button" className="text-sm underline" onClick={() => fileRef.current?.click()}>Replace photo</button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const x = e.target.files?.[0]; if (x) upload(x); e.target.value = ""; }} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Name<input className={inp} value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
        <label className="text-sm">Role<input className={inp} value={f.roleTitle} onChange={(e) => set("roleTitle", e.target.value)} /></label>
      </div>
      <label className="block text-sm">Bio<textarea rows={4} className={inp} value={f.bio} onChange={(e) => set("bio", e.target.value)} /></label>
      {fields.bio && <p className="field-error">{fields.bio}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Favourite melt<input className={inp} value={f.favourite ?? ""} onChange={(e) => set("favourite", e.target.value)} /></label>
        <label className="text-sm">Fun fact<input className={inp} value={f.funFact ?? ""} onChange={(e) => set("funFact", e.target.value)} /></label>
      </div>
      {showPrivate && (
        <div className="grid gap-3 rounded-xl bg-amber-50 p-3 ring-1 ring-amber-200 sm:grid-cols-2">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-900 sm:col-span-2">🔒 Private — owners only</p>
          <label className="text-sm">Phone<input className={inp} placeholder="[TO BE ADDED]" value={f.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />{fields.phone && <span className="field-error">{fields.phone}</span>}</label>
          <label className="text-sm">Private email<input className={inp} placeholder="[TO BE ADDED]" value={f.privateEmail ?? ""} onChange={(e) => set("privateEmail", e.target.value)} /></label>
        </div>
      )}
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isVisible} onChange={(e) => set("isVisible", e.target.checked)} /> Visible on site</label>
        <label className="flex items-center gap-2 text-sm">Order <input type="number" className="input !w-20 !py-1" value={f.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} /></label>
        <button type="button" onClick={save} className="btn-cocoa ml-auto !py-2">Save</button>
      </div>
      {msg && <p className={`text-sm font-semibold ${msg.ok ? "text-emerald-700" : "text-rose-700"}`} role="status">{msg.t}</p>}
    </section>
  );
}
