"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api-client";

export function PreorderToggle({ open }: { open: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      role="switch"
      aria-checked={open}
      onClick={async () => {
        if (!confirm(open ? "Close pre-order registrations? The public form will be hidden." : "Open pre-order registrations to the public?")) return;
        setBusy(true);
        try { await api("/api/admin/preorders/toggle", { body: { open: !open } }); router.refresh(); } finally { setBusy(false); }
      }}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ring-1 ${open ? "bg-emerald-100 text-emerald-900 ring-emerald-300" : "bg-stone-100 text-stone-700 ring-stone-300"}`}
    >
      <span className={`h-2.5 w-2.5 rounded-full ${open ? "bg-emerald-500" : "bg-stone-400"}`} /> Pre-orders {open ? "OPEN" : "CLOSED"} — click to {open ? "close" : "open"}
    </button>
  );
}
