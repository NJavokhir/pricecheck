"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ChevronDown, ImageUp, LoaderCircle, Plus, Sparkles } from "lucide-react";
import { Header } from "./header";
import { useI18n } from "./i18n-provider";
import { UserMenu } from "./user-menu";
import { resizeImage, formatUzs } from "@/lib/client-utils";
import { CATEGORIES, CATEGORY_LABELS, CITIES, CURRENCIES, PRICE_TYPES, type Currency } from "@/lib/categories";
import type { SessionUser } from "@/lib/auth";
import type { Description } from "@/lib/ai";
import type { Dict } from "@/lib/i18n";

type Item = {
  id: number;
  title: string;
  category: string;
  status: string;
  image_url: string | null;
  created_at: string;
  created_by_email: string | null;
  prices: { price: number; currency: string; price_uzs: number; price_type: string; seller_name: string | null; market: string | null }[] | null;
};

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  title: "",
  category: "",
  material: "",
  sizeCm: "",
  originStyle: "",
  notes: "",
  price: "",
  currency: "UZS" as Currency,
  priceType: "asking",
  sellerName: "",
  market: "",
  city: "Samarkand",
  observedAt: today(),
};

const STICKY = ["sellerName", "market", "city", "currency", "priceType"] as const;

function loadSticky(): Partial<typeof EMPTY> {
  try {
    return JSON.parse(localStorage.getItem("pc_sticky") || "{}");
  } catch {
    return {};
  }
}

export function ContributeApp({ user }: { user: SessionUser }) {
  const { t, lang } = useI18n();
  const [form, setForm] = useState(EMPTY);
  const [previews, setPreviews] = useState<string[]>([]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [description, setDescription] = useState<Description | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // localStorage is only available after hydration
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm((f) => ({ ...f, ...loadSticky() }));
  }, []);

  const loadItems = useCallback(async () => {
    const res = await fetch("/api/items?mine=1");
    if (res.ok) setItems((await res.json()).items);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadItems();
  }, [loadItems]);

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onPhotos(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, 3 - previews.length);
    if (!list.length) return;
    setMsg(null);
    setAnalyzing(true);
    try {
      const blobs = await Promise.all(list.map((f) => resizeImage(f, 1600)));
      setPreviews((p) => [...p, ...blobs.map((b) => URL.createObjectURL(b))]);
      const fd = new FormData();
      blobs.forEach((b, i) => fd.append("images", b, `photo${i}.jpg`));
      if (form.title) fd.append("hint", form.title);
      const res = await fetch("/api/items/autofill", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "upload failed");
      setImageUrls((u) => [...u, ...data.imageUrls]);
      // Keep the first AI description; prefill empty fields only.
      const d: Description = data.description;
      setDescription((prev) => prev ?? d);
      setForm((f) => ({
        ...f,
        title: f.title || d.title,
        category: f.category || d.category,
        material: f.material || d.material,
        sizeCm: f.sizeCm || (d.size_estimate_cm ? String(Math.round(d.size_estimate_cm)) : ""),
        originStyle: f.originStyle || (d.origin_style !== "unknown" ? d.origin_style : ""),
      }));
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : t.error });
    } finally {
      setAnalyzing(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!imageUrls.length || !form.price) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, price: Number(form.price.replace(/[^\d.]/g, "")), imageUrls, description }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "save failed");
      const sticky = Object.fromEntries(STICKY.map((k) => [k, form[k]]));
      try {
        localStorage.setItem("pc_sticky", JSON.stringify(sticky));
      } catch {}
      setForm({ ...EMPTY, ...sticky, observedAt: form.observedAt });
      setPreviews([]);
      setImageUrls([]);
      setDescription(null);
      setMsg({ ok: true, text: `${t.saved} (#${data.item.id} ${data.item.title})` });
      loadItems();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : t.error });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col">
      <Header showCurrency={false} width="max-w-2xl" />
      <UserMenu user={user} current="contribute" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6 sm:px-6">
        <h1 className="mb-4 text-2xl font-semibold tracking-tight">{t.addItem}</h1>
        {msg && (
          <div
            className={`mb-3 rounded-xl p-3 text-sm ${msg.ok ? "bg-[var(--good-soft)] text-[var(--good)]" : "bg-[var(--bad-soft)] text-[var(--bad)]"}`}
          >
            {msg.text}
          </div>
        )}

        <form onSubmit={save} className="card space-y-5 p-5 sm:p-6">
          <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--brand)]" /> {t.quickHint}
          </p>

          {/* 1. Photo */}
          <div>
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { onPhotos(e.target.files); e.target.value = ""; }} />
            <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={(e) => { onPhotos(e.target.files); e.target.value = ""; }} />
            {previews.length === 0 ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={() => cameraRef.current?.click()} className="btn btn-primary btn-lg h-28 flex-col">
                  <Camera className="h-7 w-7" strokeWidth={1.75} /> {t.takePhoto}
                </button>
                <button type="button" onClick={() => galleryRef.current?.click()} className="btn btn-ghost btn-lg h-28 flex-col">
                  <ImageUp className="h-7 w-7" strokeWidth={1.75} /> {t.fromGallery}
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {previews.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={p} alt="" className="h-24 w-24 rounded-xl object-cover" />
                  ))}
                  {previews.length < 3 && (
                    <button
                      type="button"
                      onClick={() => galleryRef.current?.click()}
                      className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[var(--line-strong)] bg-[var(--bg-elev)] text-[11px] font-medium text-[var(--muted)] transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
                    >
                      <Plus className="h-5 w-5" /> {t.addMorePhotos}
                    </button>
                  )}
                </div>
                {analyzing ? (
                  <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[var(--brand)]">
                    <LoaderCircle className="h-4 w-4 animate-spin" /> {t.analyzing}
                  </p>
                ) : description ? (
                  <p className="mt-3 flex items-start gap-2 rounded-lg bg-[var(--brand-soft)] px-3 py-2 text-sm text-[var(--brand-ink)]">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" />
                    <span>
                      <span className="font-semibold">{t.aiDetected}:</span> {form.title}
                      {form.category ? ` · ${CATEGORY_LABELS[form.category as keyof typeof CATEGORY_LABELS]?.[lang] ?? form.category}` : ""}
                    </span>
                  </p>
                ) : null}
              </>
            )}
          </div>

          {/* 2. Price */}
          <div>
            <label className="label" htmlFor="price">
              {t.price}
            </label>
            <div className="flex overflow-hidden rounded-xl border border-[var(--line-strong)] bg-[var(--card)] focus-within:border-[var(--brand)] focus-within:shadow-[0_0_0_4px_var(--brand-ring)]">
              <input
                id="price"
                className="num min-w-0 flex-1 bg-transparent px-4 py-3.5 text-xl font-semibold outline-none"
                inputMode="numeric"
                placeholder="150 000"
                required
                value={form.price}
                onChange={set("price")}
              />
              <select aria-label={t.currency} className="border-l border-[var(--line)] bg-[var(--bg-elev)] px-3 text-base font-semibold outline-none" value={form.currency} onChange={set("currency")}>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <button className="btn btn-primary btn-lg w-full" disabled={saving || analyzing || !imageUrls.length || !form.price}>
            {saving && <LoaderCircle className="h-5 w-5 animate-spin" />}
            {saving ? t.saving : t.save}
          </button>

          {/* Optional details, collapsed */}
          <details className="group rounded-xl border border-[var(--line)] bg-[var(--bg-elev)]">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-[var(--fg-2)]">
              {t.moreDetails}
              <ChevronDown className="h-4 w-4 text-[var(--muted)] transition group-open:rotate-180" />
            </summary>
            <div className="space-y-4 border-t border-[var(--line)] p-3 sm:p-4">
          <Field label={t.title}>
            <input className="input" value={form.title} onChange={set("title")} />
          </Field>
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <Field label={t.category}>
              <select className="input" value={form.category} onChange={set("category")}>
                <option value="">—</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c][lang]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t.sizeCm}>
              <input className="input" inputMode="decimal" value={form.sizeCm} onChange={set("sizeCm")} />
            </Field>
            <Field label={t.material}>
              <input className="input" value={form.material} onChange={set("material")} />
            </Field>
            <Field label={t.style}>
              <input className="input" value={form.originStyle} onChange={set("originStyle")} placeholder="Rishtan, Gijduvan…" />
            </Field>
          </div>

            <div>
              <label className="label">{t.priceType}</label>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {PRICE_TYPES.map((p) => (
                  <button
                    type="button"
                    key={p}
                    onClick={() => setForm((f) => ({ ...f, priceType: p }))}
                    className={`rounded-lg border px-1 py-2.5 text-xs font-semibold ${
                      form.priceType === p ? "border-[var(--brand)] bg-[var(--brand)] text-white" : "border-[var(--line-strong)] bg-[var(--card)]"
                    }`}
                  >
                    {t[p as keyof Dict]}
                  </button>
                ))}
              </div>
            </div>

          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            <Field label={t.seller}>
              <input className="input" value={form.sellerName} onChange={set("sellerName")} />
            </Field>
            <Field label={t.market}>
              <input className="input" value={form.market} onChange={set("market")} placeholder="Siyob, Registon…" />
            </Field>
            <Field label={t.city}>
              <select className="input" value={form.city} onChange={set("city")}>
                {CITIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label={t.date}>
              <input className="input" type="date" value={form.observedAt} onChange={set("observedAt")} />
            </Field>
          </div>
          <Field label={t.notes}>
            <textarea className="input" rows={2} value={form.notes} onChange={set("notes")} />
          </Field>
            </div>
          </details>
        </form>

        <h2 className="mb-3 mt-10 text-lg font-semibold tracking-tight">
          {t.myItems} <span className="text-[var(--muted)]">({items.length})</span>
        </h2>
        <ItemList items={items} onChange={loadItems} t={t} />
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

export function ItemList({ items, onChange, t, admin = false }: { items: Item[]; onChange: () => void; t: Dict; admin?: boolean }) {
  const [adding, setAdding] = useState<number | null>(null);
  const [price, setPrice] = useState("");
  const [priceType, setPriceType] = useState("asking");
  const [market, setMarket] = useState("");

  if (!items.length) return <p className="text-sm text-[var(--muted)]">{t.noItems}</p>;

  async function addPrice(id: number) {
    const sticky = (() => {
      try {
        return JSON.parse(localStorage.getItem("pc_sticky") || "{}");
      } catch {
        return {};
      }
    })();
    await fetch(`/api/items/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        price: Number(price.replace(/[^\d.]/g, "")),
        currency: "UZS",
        priceType,
        market: market || sticky.market,
        city: sticky.city,
      }),
    });
    setAdding(null);
    setPrice("");
    setMarket("");
    onChange();
  }

  async function remove(id: number) {
    if (!window.confirm(`${t.delete} #${id}?`)) return;
    await fetch(`/api/items/${id}`, { method: "DELETE" });
    onChange();
  }

  async function setStatus(id: number, status: string) {
    await fetch(`/api/items/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    onChange();
  }

  return (
    <ul className="space-y-2">
      {items.map((it) => (
        <li key={it.id} className={`card p-3 ${it.status === "rejected" ? "opacity-50" : ""}`}>
          <div className="flex flex-wrap gap-x-3 gap-y-2 sm:flex-nowrap">
            {it.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={it.image_url} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" loading="lazy" />
            ) : (
              <div className="h-16 w-16 shrink-0 rounded-lg bg-[var(--line)]" />
            )}
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-semibold leading-snug">
                #{it.id} {it.title}
              </p>
              <p className="break-words text-xs text-[var(--muted)]">
                {it.category} · {it.status}
                {admin && it.created_by_email ? ` · ${it.created_by_email}` : ""}
              </p>
              {(it.prices ?? []).slice(0, 3).map((p, i) => (
                <p key={i} className="text-xs">
                  <b>{formatUzs(Number(p.price_uzs))}</b>
                  <span className="text-[var(--muted)]">
                    {" "}
                    · {t[p.price_type as keyof Dict] ?? p.price_type}
                    {p.market ? ` · ${p.market}` : ""}
                  </span>
                </p>
              ))}
            </div>
            <div className="-mb-1 flex w-full justify-end gap-1 border-t border-[var(--line)] pt-1 text-xs sm:mb-0 sm:w-auto sm:shrink-0 sm:flex-col sm:items-end sm:gap-0 sm:border-0 sm:pt-0">
              <button onClick={() => setAdding(adding === it.id ? null : it.id)} className="px-2.5 py-2 font-semibold text-[var(--brand)] sm:py-1.5">
                {t.addPrice}
              </button>
              {admin && it.status !== "rejected" && (
                <button onClick={() => setStatus(it.id, "rejected")} className="px-2.5 py-2 text-[var(--warn)] sm:py-1.5">
                  {t.reject}
                </button>
              )}
              {admin && it.status !== "approved" && (
                <button onClick={() => setStatus(it.id, "approved")} className="px-2.5 py-2 text-[var(--good)] sm:py-1.5">
                  {t.approve}
                </button>
              )}
              <button onClick={() => remove(it.id)} className="px-2.5 py-2 text-[var(--bad)] sm:py-1.5">
                {t.delete}
              </button>
            </div>
          </div>
          {adding === it.id && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_auto]">
              <input className="input" inputMode="numeric" placeholder={`${t.price} (UZS)`} value={price} onChange={(e) => setPrice(e.target.value)} />
              <select className="input" value={priceType} onChange={(e) => setPriceType(e.target.value)}>
                {PRICE_TYPES.map((p) => (
                  <option key={p} value={p}>
                    {t[p as keyof Dict]}
                  </option>
                ))}
              </select>
              <input className="input" placeholder={t.market} value={market} onChange={(e) => setMarket(e.target.value)} />
              <button className="btn btn-primary py-2" disabled={!price} onClick={() => addPrice(it.id)}>
                {t.save}
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
