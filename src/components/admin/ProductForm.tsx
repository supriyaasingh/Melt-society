"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { ART_VARIANTS, productInputSchema } from "@/lib/validation";
import { paiseToRupees } from "@/lib/money";
import { zodFields } from "@/components/forms/Field";
import { ChocoArt } from "@/components/art/ChocoArt";

type Variant = { id?: number; name: string; sku: string; priceOverridePaise: number | null; swatchColor: string; isActive: boolean; stock: number; lowStockThreshold: number };
type Initial = {
  name: string; slug: string; categoryId: number; shortDescription: string; description: string; pricePaise: number | null;
  allergenInfo: string; servingInstructions: string; preparationSteps: string; netWeight: string; shelfLife: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED"; isFeatured: boolean; isDemo: boolean; artVariant: string; accentColor: string; sortOrder: number;
  ingredients: string[]; allergens: string[]; variants: Variant[];
};

const blank = (catId: number): Initial => ({
  name: "", slug: "", categoryId: catId, shortDescription: "", description: "", pricePaise: null, allergenInfo: "", servingInstructions: "",
  preparationSteps: "", netWeight: "", shelfLife: "", status: "DRAFT", isFeatured: false, isDemo: false, artVariant: "bomb", accentColor: "#F6A6B5", sortOrder: 0,
  ingredients: [], allergens: [], variants: [{ name: "Original", sku: "", priceOverridePaise: null, swatchColor: "#75432E", isActive: true, stock: 0, lowStockThreshold: 5 }],
});

const toPaise = (s: string) => (s.trim() === "" ? null : Math.round(Number(s) * 100));
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120);

export function ProductForm({ categories, productId, initial }: { categories: { id: number; name: string }[]; productId?: number; initial?: Initial }) {
  const router = useRouter();
  const [f, setF] = useState<Initial>(initial ?? blank(categories[0]?.id ?? 0));
  const [price, setPrice] = useState(paiseToRupees(f.pricePaise));
  const [vPrices, setVPrices] = useState(f.variants.map((v) => paiseToRupees(v.priceOverridePaise)));
  const [ing, setIng] = useState(f.ingredients.join(", "));
  const [alg, setAlg] = useState(f.allergens.join(", "));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Initial>(k: K, v: Initial[K]) => setF((s) => ({ ...s, [k]: v }));
  const setV = (i: number, patch: Partial<Variant>) => setF((s) => ({ ...s, variants: s.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) }));
  const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
  const err = (k: string) => errors[k] && <p className="field-error">{errors[k]}</p>;

  const save = async () => {
    const body = { ...f, pricePaise: toPaise(price), ingredients: list(ing), allergens: list(alg), variants: f.variants.map((v, i) => ({ ...v, priceOverridePaise: toPaise(vPrices[i] ?? "") })) };
    const parsed = productInputSchema.safeParse(body);
    if (!parsed.success) { setErrors(zodFields(parsed.error.issues)); setMsg({ t: "Please fix the highlighted fields", ok: false }); return; }
    setBusy(true); setErrors({}); setMsg(null);
    try {
      if (productId) { await api(`/api/admin/products/${productId}`, { method: "PATCH", body }); setMsg({ t: "Saved ✓", ok: true }); router.refresh(); }
      else { const r = await api<{ id: number }>("/api/admin/products", { body }); router.push(`/admin/products/${r.id}`); }
    } catch (e) {
      if (e instanceof ApiError) { setErrors(e.fields ?? {}); setMsg({ t: e.message, ok: false }); } else setMsg({ t: "Save failed", ok: false });
    } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!productId || !confirm("Delete this product? Products that have been ordered are archived instead.")) return;
    const r = await api<{ archived?: boolean }>(`/api/admin/products/${productId}`, { method: "DELETE" });
    alert(r.archived ? "Product archived (it has order history)." : "Product deleted.");
    router.push("/admin/products"); router.refresh();
  };

  const box = "rounded-2xl bg-white p-5 ring-1 ring-cocoa/10 space-y-4";
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid gap-5 xl:grid-cols-[1fr_340px]" noValidate>
      <div className="space-y-5">
        <section className={box}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="p-name">Name</label><input id="p-name" className="input" value={f.name} onChange={(e) => { set("name", e.target.value); if (!productId) set("slug", slugify(e.target.value)); }} />{err("name")}</div>
            <div><label className="label" htmlFor="p-slug">URL slug</label><input id="p-slug" className="input" value={f.slug} onChange={(e) => set("slug", e.target.value)} />{err("slug")}</div>
            <div><label className="label" htmlFor="p-cat">Category</label><select id="p-cat" className="input" value={f.categoryId} onChange={(e) => set("categoryId", Number(e.target.value))}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label" htmlFor="p-price">Base price (₹)</label><input id="p-price" className="input" inputMode="decimal" placeholder="Leave empty = “Price at launch”" value={price} onChange={(e) => setPrice(e.target.value)} />{err("pricePaise")}</div>
          </div>
          <div><label className="label" htmlFor="p-short">Short description (cards)</label><input id="p-short" className="input" maxLength={280} value={f.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} />{err("shortDescription")}</div>
          <div><label className="label" htmlFor="p-desc">Full description</label><textarea id="p-desc" rows={5} className="input" value={f.description} onChange={(e) => set("description", e.target.value)} />{err("description")}</div>
        </section>

        <section className={box}>
          <h2 className="font-display text-lg font-semibold">Flavours, prices & stock</h2>
          {f.variants.map((v, i) => (
            <div key={v.id ?? `n${i}`} className="grid gap-2 rounded-xl bg-cream/60 p-3 sm:grid-cols-[1.4fr_1fr_0.8fr_0.7fr_0.7fr_auto_auto] sm:items-end">
              <div><label className="text-xs font-semibold">Flavour</label><input className="input !py-2" value={v.name} onChange={(e) => setV(i, { name: e.target.value })} />{err(`variants.${i}.name`)}</div>
              <div><label className="text-xs font-semibold">SKU</label><input className="input !py-2" value={v.sku} onChange={(e) => setV(i, { sku: e.target.value.toUpperCase() })} />{err(`variants.${i}.sku`)}</div>
              <div><label className="text-xs font-semibold">Price ₹ (opt.)</label><input className="input !py-2" inputMode="decimal" placeholder="base" value={vPrices[i] ?? ""} onChange={(e) => setVPrices((p) => { const n = [...p]; n[i] = e.target.value; return n; })} /></div>
              <div><label className="text-xs font-semibold">Stock</label><input className="input !py-2" type="number" min={0} value={v.stock} onChange={(e) => setV(i, { stock: Number(e.target.value) })} /></div>
              <div><label className="text-xs font-semibold">Low at</label><input className="input !py-2" type="number" min={0} value={v.lowStockThreshold} onChange={(e) => setV(i, { lowStockThreshold: Number(e.target.value) })} /></div>
              <div><label className="text-xs font-semibold">Colour</label><input type="color" className="block h-10 w-12 rounded" value={v.swatchColor} onChange={(e) => setV(i, { swatchColor: e.target.value })} /></div>
              <div className="flex items-center gap-2 pb-2">
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={v.isActive} onChange={(e) => setV(i, { isActive: e.target.checked })} />Available</label>
                {f.variants.length > 1 && <button type="button" aria-label="Remove flavour" className="text-rose-700" onClick={() => { setF((s) => ({ ...s, variants: s.variants.filter((_, j) => j !== i) })); setVPrices((p) => p.filter((_, j) => j !== i)); }}>✕</button>}
              </div>
            </div>
          ))}
          {err("variants")}
          <button type="button" className="text-sm font-semibold underline" onClick={() => { setF((s) => ({ ...s, variants: [...s.variants, { name: "", sku: "", priceOverridePaise: null, swatchColor: "#75432E", isActive: true, stock: 0, lowStockThreshold: 5 }] })); setVPrices((p) => [...p, ""]); }}>+ Add flavour</button>
        </section>

        <section className={box}>
          <h2 className="font-display text-lg font-semibold">Ingredients & allergens</h2>
          <div><label className="label" htmlFor="p-ing">Ingredients (comma separated, in order)</label><textarea id="p-ing" rows={2} className="input" value={ing} onChange={(e) => setIng(e.target.value)} placeholder="Confirm with your recipe/labels before publishing" /></div>
          <div><label className="label" htmlFor="p-alg">Allergens (comma separated)</label><input id="p-alg" className="input" value={alg} onChange={(e) => setAlg(e.target.value)} placeholder="e.g. Milk, Soy, Tree nuts" /></div>
          <div><label className="label" htmlFor="p-algi">Allergen note</label><textarea id="p-algi" rows={2} className="input" value={f.allergenInfo} onChange={(e) => set("allergenInfo", e.target.value)} placeholder="e.g. Made in a kitchen that also handles nuts." /></div>
          <div><label className="label" htmlFor="p-prep">Preparation steps (one per line)</label><textarea id="p-prep" rows={4} className="input" value={f.preparationSteps} onChange={(e) => set("preparationSteps", e.target.value)} /></div>
          <div><label className="label" htmlFor="p-serv">Serving & storage</label><textarea id="p-serv" rows={2} className="input" value={f.servingInstructions} onChange={(e) => set("servingInstructions", e.target.value)} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="p-net">Net weight</label><input id="p-net" className="input" value={f.netWeight} onChange={(e) => set("netWeight", e.target.value)} /></div>
            <div><label className="label" htmlFor="p-shelf">Shelf life</label><input id="p-shelf" className="input" value={f.shelfLife} onChange={(e) => set("shelfLife", e.target.value)} /></div>
          </div>
        </section>
      </div>

      <aside className="space-y-5">
        <section className={box}>
          <div><label className="label" htmlFor="p-status">Status</label><select id="p-status" className="input" value={f.status} onChange={(e) => set("status", e.target.value as Initial["status"])}><option value="DRAFT">Draft (hidden)</option><option value="ACTIVE">Active (visible)</option><option value="ARCHIVED">Archived (hidden)</option></select></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} /> Feature on homepage</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isDemo} onChange={(e) => set("isDemo", e.target.checked)} /> Placeholder / demo data (untick once reviewed)</label>
          <div><label className="label" htmlFor="p-sort">Sort order</label><input id="p-sort" type="number" className="input" value={f.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} /></div>
        </section>
        <section className={box}>
          <h2 className="font-display text-lg font-semibold">Illustration (shown until a photo is uploaded)</h2>
          <div className="grid grid-cols-5 gap-2">
            {ART_VARIANTS.map((a) => (
              <button type="button" key={a} aria-pressed={f.artVariant === a} aria-label={a} onClick={() => set("artVariant", a)} className={`rounded-xl p-1 ring-2 ${f.artVariant === a ? "ring-cocoa" : "ring-transparent"}`}><ChocoArt variant={a} accent={f.accentColor} /></button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">Accent colour <input type="color" value={f.accentColor} onChange={(e) => set("accentColor", e.target.value)} /></label>
        </section>
        <div className="sticky top-4 space-y-2">
          {msg && <p className={`rounded-xl p-3 text-sm font-semibold ${msg.ok ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"}`} role="status">{msg.t}</p>}
          <button className="btn-cocoa w-full" disabled={busy}>{busy ? "Saving…" : productId ? "Save changes" : "Create product"}</button>
          {productId && <button type="button" onClick={remove} className="w-full text-sm font-semibold text-rose-700 underline">Delete / archive product</button>}
        </div>
      </aside>
    </form>
  );
}
