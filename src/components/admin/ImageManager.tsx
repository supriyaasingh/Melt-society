"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api } from "@/lib/api-client";

export function ImageManager({ productId, images }: { productId: number; images: { id: number; url: string; altText: string }[] }) {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const upload = async (file: File) => {
    setErr(null);
    if (file.size > 5 * 1024 * 1024) return setErr("Images must be 5 MB or smaller");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setErr("Use JPEG, PNG or WebP");
    setBusy(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/admin/products/${productId}/images`, { method: "POST", body: fd });
    setBusy(false);
    if (!res.ok) return setErr((await res.json().catch(() => ({}))).error ?? "Upload failed");
    router.refresh();
  };
  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-cocoa/10">
      <h2 className="font-display text-lg font-semibold">Photos</h2>
      <p className="text-xs text-cocoa/55">JPEG/PNG/WebP up to 5 MB. Images are resized, converted to WebP and stripped of location metadata. The first photo is the main one.</p>
      <div className="mt-3 flex flex-wrap gap-3">
        {images.map((i) => (
          <div key={i.id} className="relative h-28 w-28 overflow-hidden rounded-xl ring-1 ring-cocoa/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={i.url} alt={i.altText} className="h-full w-full object-cover" />
            <button type="button" aria-label="Delete photo" className="absolute right-1 top-1 rounded-full bg-white/90 px-2 text-rose-700" onClick={async () => { if (confirm("Delete this photo?")) { await api(`/api/admin/products/${productId}/images?imageId=${i.id}`, { method: "DELETE" }); router.refresh(); } }}>✕</button>
          </div>
        ))}
        <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="grid h-28 w-28 place-items-center rounded-xl border-2 border-dashed border-cocoa/25 text-sm text-cocoa/60 hover:border-cocoa">{busy ? "Uploading…" : "+ Upload"}</button>
        <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
      </div>
      {err && <p className="field-error">{err}</p>}
    </section>
  );
}
