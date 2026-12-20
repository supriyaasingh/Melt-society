"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";

/** Inline select that PATCHes { [field]: value } to an admin endpoint. */
export function StatusSelect({ url, field, value, options, label }: { url: string; field: string; value: string; options: string[]; label: string }) {
  const router = useRouter();
  const [v, setV] = useState(value);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      <label className="sr-only" htmlFor={`${url}-${field}`}>{label}</label>
      <select id={`${url}-${field}`} value={v} disabled={busy} className="rounded-lg border border-cocoa/15 bg-white px-2 py-1 text-sm"
        onChange={async (e) => {
          const next = e.target.value, prev = v;
          setV(next); setBusy(true); setErr(null);
          try { await api(url, { method: "PATCH", body: { [field]: next } }); router.refresh(); }
          catch (x) { setV(prev); setErr(x instanceof ApiError ? x.message : "Failed"); }
          finally { setBusy(false); }
        }}>
        {options.map((o) => <option key={o} value={o}>{o.replace("_", " ").toLowerCase()}</option>)}
      </select>
      {err && <span className="text-xs text-rose-700" role="alert">{err}</span>}
    </span>
  );
}
