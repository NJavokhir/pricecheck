"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  CircleCheck,
  Database,
  HandCoins,
  MapPin,
  MessageSquareQuote,
  Sparkles,
  Store,
  ThumbsUp,
  ArrowUp,
  ArrowDown,
  Ban,
  Target,
  TriangleAlert,
} from "lucide-react";
import { useI18n } from "./i18n-provider";
import { formatMoney } from "@/lib/client-utils";
import { judgeSellerPrice, negotiation, type PriceEstimate, type Verdict } from "@/lib/pricing";
import type { MatchView } from "@/lib/scan";
import type { Description } from "@/lib/ai";
import { CATEGORY_LABELS, CURRENCIES, type Category, type Currency } from "@/lib/categories";
import { PHRASES, format, type Dict } from "@/lib/i18n";

export type ScanResponse = {
  scanId: number;
  imageUrl: string;
  description: Description;
  price: PriceEstimate;
  matches: MatchView[];
  rates: Record<string, number>;
  sellerPrice: { amount: number; currency: Currency } | null;
};

const CONF_STYLE: Record<PriceEstimate["confidence"], string> = {
  high: "bg-[var(--good-soft)] text-[var(--good)]",
  medium: "bg-[var(--warn-soft)] text-[var(--warn)]",
  // No market data yet: an AI estimate, shown neutrally (the note below the scale says so).
  low: "bg-[var(--brand-soft)] text-[var(--brand)]",
};

const VERDICT_STYLE: Record<Verdict, { box: string; color: string }> = {
  great: { box: "bg-[var(--good-soft)] text-[var(--good)]", color: "var(--good)" },
  fair: { box: "bg-[var(--good-soft)] text-[var(--good)]", color: "var(--good)" },
  high: { box: "bg-[var(--warn-soft)] text-[var(--warn)]", color: "var(--warn)" },
  overpriced: { box: "bg-[var(--bad-soft)] text-[var(--bad)]", color: "var(--bad)" },
};

/** "1 150 000 – 1 750 000 so'm" instead of repeating the unit on both sides. */
const dropUnit = (s: string) => s.replace(/\s*(so'm|₽)$/, "");

/** Horizontal scale: fair zone, typical price tick and (optional) seller marker. */
export function PriceScale({
  low,
  mid,
  high,
  seller,
  verdict,
  fmt,
  sellerLabel,
}: {
  low: number;
  mid: number;
  high: number;
  seller?: number | null;
  verdict?: Verdict | null;
  fmt: (v: number) => string;
  sellerLabel: string;
}) {
  const min = Math.min(low * 0.55, seller ? seller * 0.9 : Infinity);
  const max = Math.max(high * 1.5, seller ? seller * 1.1 : 0);
  const pct = (v: number) => Math.max(1, Math.min(99, ((v - min) / (max - min)) * 100));
  const pos = (v: number) => `${pct(v)}%`;
  // Shift a label by its own position so it never leaves the track (0% -> left edge, 100% -> right edge).
  const inside = (v: number) => ({ left: pos(v), transform: `translateX(-${pct(v)}%)` });
  // Merge the two edge labels when they would collide on the narrowest track (~240px, ~6px per character).
  const narrow = ((pct(high) - pct(low)) / 100) * 240 < (fmt(low).length + fmt(high).length) * 3 + 10;
  const sellerColor = verdict ? VERDICT_STYLE[verdict].color : "var(--fg)";
  return (
    <div className={`relative ${seller ? "pt-9" : "pt-2"}`}>
      {seller ? (
        <>
          <span className="num absolute top-0 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-bold text-white" style={{ background: sellerColor, ...inside(seller) }}>
            {sellerLabel} {fmt(seller)}
          </span>
          <span className="absolute top-5 block h-3 w-px" style={{ left: pos(seller), background: sellerColor }} />
        </>
      ) : null}
      <div className="relative h-2.5 rounded-full bg-gradient-to-r from-[var(--good-soft)] via-[var(--line)] to-[var(--bad-soft)]">
        <div
          className="absolute inset-y-0 rounded-full bg-[var(--brand)]"
          style={{ left: pos(low), width: `calc(${pos(high)} - ${pos(low)})` }}
        />
        <div className="absolute -top-1 h-[18px] w-[3px] -translate-x-1/2 rounded-full bg-[var(--card)] ring-2 ring-[var(--brand-ink)]" style={{ left: pos(mid) }} />
        {seller ? (
          <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[var(--card)] shadow" style={{ left: pos(seller), background: sellerColor }} />
        ) : null}
      </div>
      <div className="relative mt-2 h-4 text-[11px] font-medium text-[var(--muted)]">
        {narrow ? (
          <span className="num absolute whitespace-nowrap" style={inside((low + high) / 2)}>
            {dropUnit(fmt(low))} – {fmt(high)}
          </span>
        ) : (
          <>
            <span className="num absolute whitespace-nowrap" style={inside(low)}>
              {fmt(low)}
            </span>
            <span className="num absolute whitespace-nowrap" style={inside(high)}>
              {fmt(high)}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export function ResultView({
  data,
  preview,
  currency,
  onReset,
  hasPass = false,
  onGetPass,
}: {
  data: ScanResponse;
  preview: string | null;
  currency: Currency;
  onReset: () => void;
  hasPass?: boolean;
  onGetPass?: () => void;
}) {
  const { t, lang } = useI18n();
  const { price, description, matches, rates } = data;
  const [seller, setSeller] = useState(data.sellerPrice);
  const m = (uzs: number) => formatMoney(uzs, currency, rates);
  const mUzs = (uzs: number) => formatMoney(uzs, "UZS", rates);

  const sellerUzs = seller ? seller.amount * (rates[seller.currency] || 1) : null;
  const verdict = sellerUzs ? judgeSellerPrice(sellerUzs, price) : null;
  const neg = negotiation(price);
  const cat = CATEGORY_LABELS[description.category as Category]?.[lang] ?? description.category;
  const chips = [
    description.material,
    description.origin_style && description.origin_style !== "unknown" ? description.origin_style : null,
    description.size_estimate_cm ? `~${Math.round(description.size_estimate_cm)} cm` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="fade-up">
      <button onClick={onReset} className="mb-3 inline-flex items-center gap-1.5 py-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--fg)]">
        <ArrowLeft className="h-4 w-4" /> {t.newScan}
      </button>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-8">
        {/* Left: identified item */}
        <aside className="lg:col-span-5">
          <div className="card overflow-hidden lg:sticky lg:top-24">
            <div className="flex gap-4 p-4 lg:block lg:p-0">
              {preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover lg:aspect-square lg:h-auto lg:w-full lg:rounded-none" />
              )}
              <div className="min-w-0 lg:p-5">
                <p className="text-xs font-medium text-[var(--muted)]">
                  {t.yourItem} · {cat}
                </p>
                <h1 className="mt-0.5 text-lg font-semibold leading-snug tracking-tight lg:text-xl">{description.title}</h1>
                {chips.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {chips.map((c) => (
                      <span key={c} className="pill whitespace-normal rounded-xl border border-[var(--line)] bg-[var(--bg-elev)] font-medium leading-snug text-[var(--fg-2)]">
                        {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Right: price & guidance */}
        <div className="space-y-5 lg:col-span-7">
          <section className="card-elev p-5 sm:p-7">
            {sellerUzs && verdict && (
              <div className={`mb-6 flex items-center gap-3.5 rounded-2xl px-4 py-4 sm:px-5 ${VERDICT_STYLE[verdict].box}`}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--card)]">
                  {verdict === "great" || verdict === "fair" ? <CircleCheck className="h-6 w-6" /> : <TriangleAlert className="h-6 w-6" />}
                </span>
                <div className="min-w-0">
                  <p className="text-lg font-semibold leading-tight sm:text-xl">{t[`verdict_${verdict}` as keyof Dict]}</p>
                  <p className="num mt-1 text-sm font-medium">
                    {t.sellerSays} {m(sellerUzs)}
                    {sellerUzs > price.high ? ` · +${m(sellerUzs - price.mid)}` : ""}
                  </p>
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-[var(--muted)]">{t.estimatedFair}</p>
              <span className={`pill ${CONF_STYLE[price.confidence]}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {t[`conf_${price.confidence}` as keyof Dict]}
              </span>
            </div>
            <p className={`num mt-2 font-semibold tracking-tight ${currency === "UZS" ? "text-[1.75rem] leading-tight sm:text-4xl" : "text-[2.4rem] leading-none min-[390px]:text-[2.6rem] sm:text-5xl"}`}>
              <span className="whitespace-nowrap">
                {dropUnit(m(price.low))} <span className="text-[var(--muted)]">–</span>
              </span>{" "}
              <span className="whitespace-nowrap">{m(price.high)}</span>
            </p>
            <p className="num mt-2 text-sm text-[var(--muted)]">
              {t.typical} <span className="font-semibold text-[var(--fg)]">{m(price.mid)}</span>
              {currency !== "UZS" && (
                <>
                  {" "}
                  · {mUzs(price.low)} – {mUzs(price.high)}
                </>
              )}
            </p>

            <div className="mt-7">
              <PriceScale low={price.low} mid={price.mid} high={price.high} seller={sellerUzs} verdict={verdict} fmt={m} sellerLabel={t.sellerMarker} />
            </div>

            {!(sellerUzs && verdict) && <SellerPriceInline t={t} onSet={setSeller} />}

            <div className="mt-6 flex items-start gap-2.5 border-t border-[var(--line)] pt-4 text-xs leading-relaxed text-[var(--muted)]">
              {price.basis === "dataset" ? <Database className="mt-0.5 h-4 w-4 shrink-0" /> : <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />}
              <span>
                {price.basis === "dataset"
                  ? format(t.basisDataset, { n: price.sampleSize, m: price.itemCount, date: price.latestDate ?? "—" })
                  : t.basisAi}
              </span>
            </div>
          </section>

          {/* Negotiation */}
          <section className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-semibold">
              <HandCoins className="h-5 w-5 text-[var(--brand)]" /> {t.negotiate}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
              <Ladder icon={<MessageSquareQuote className="h-4 w-4" />} label={t.openWith} value={m(neg.openWith)} color="var(--good)" row />
              <Ladder icon={<Target className="h-4 w-4" />} label={t.aimFor} value={m(neg.target)} color="var(--brand)" row />
              <Ladder icon={<Ban className="h-4 w-4" />} label={t.walkAway} value={m(neg.walkAway)} color="var(--bad)" row />
            </div>
            <ul className="mt-5 space-y-2.5 text-sm text-[var(--fg-2)]">
              {[t.tip1, t.tip2, t.tip3].map((tip, i) => (
                <li key={i} className="flex gap-3">
                  <span className="num mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--bg)] text-[11px] font-bold text-[var(--muted)]">{i + 1}</span>
                  {tip}
                </li>
              ))}
            </ul>
            {lang !== "uz" && (
              <details className="group mt-5 rounded-xl border border-[var(--line)] bg-[var(--bg-elev)]">
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold">
                  {t.phrases} · O&apos;zbekcha
                  <ChevronDown className="h-4 w-4 text-[var(--muted)] transition group-open:rotate-180" />
                </summary>
                <ul className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
                  {PHRASES.map((p) => (
                    <li key={p.uz} className="px-4 py-2.5 text-sm">
                      <p className="font-semibold">{p.uz}</p>
                      <p className="text-xs text-[var(--muted)]">
                        [{p.say}] — {lang === "ru" ? p.ru : p.en}
                      </p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>

          {/* Similar items */}
          {matches.length > 0 && (
            <section className="card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 font-semibold">
                <Store className="h-5 w-5 text-[var(--brand)]" /> {t.similar}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {matches.slice(0, 6).map((it) => {
                  const p = it.prices[0];
                  return (
                    <article key={it.id} className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--bg-elev)]">
                      <div className="relative">
                        {it.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={it.imageUrl} alt="" className="aspect-square w-full object-cover" loading="lazy" />
                        ) : (
                          <div className="aspect-square w-full bg-[var(--line)]" />
                        )}
                        <span className="pill absolute left-2 top-2 bg-[var(--card)]/90 text-[10px] text-[var(--brand)] backdrop-blur">
                          {t[`relation_${it.relation}` as keyof Dict]}
                        </span>
                      </div>
                      <div className="p-2.5">
                        <p className="line-clamp-2 text-xs font-medium leading-snug">{it.title}</p>
                        {p && (
                          <>
                            <p className="num mt-1.5 text-sm font-semibold">{m(p.price_uzs)}</p>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--muted)]">
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span className="truncate">
                                {[p.market || p.seller_name, p.city].filter(Boolean).join(", ") || (t[p.price_type as keyof Dict] ?? p.price_type)}
                              </span>
                            </p>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          <Feedback scanId={data.scanId} t={t} />
          {!hasPass && <Plans scanId={data.scanId} t={t} onChoose={onGetPass} />}

          <button onClick={onReset} className="btn btn-primary btn-lg w-full">
            {t.scanAnother}
          </button>
        </div>
      </div>
    </div>
  );
}

/** `row`: long values (so'm) get a full-width row on phones instead of a third of the screen. */
function Ladder({ icon, label, value, color, row }: { icon: React.ReactNode; label: string; value: string; color: string; row?: boolean }) {
  return (
    <div className={`min-w-0 rounded-xl border border-[var(--line)] bg-[var(--bg-elev)] p-2.5 sm:block sm:p-3 ${row ? "flex items-center gap-3" : ""}`}>
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}>
        {icon}
      </span>
      <p className={`leading-tight text-[var(--muted)] sm:mt-2.5 sm:text-[11px] ${row ? "flex-1 text-xs" : "mt-2.5 break-words text-[11px]"}`}>{label}</p>
      <p className={`num whitespace-nowrap text-[15px] font-semibold sm:mt-1 sm:text-base ${row ? "" : "mt-1"}`} style={{ color }}>
        {value}
      </p>
    </div>
  );
}

function SellerPriceInline({ t, onSet }: { t: Dict; onSet: (v: { amount: number; currency: Currency }) => void }) {
  const [v, setV] = useState("");
  const [c, setC] = useState<Currency>("UZS");
  const amount = Number(v.replace(/[^\d.]/g, ""));
  return (
    <div className="mt-6 rounded-xl border border-dashed border-[var(--line-strong)] p-3">
      <p className="mb-2 text-xs font-medium text-[var(--muted)]">{t.addSellerPrice}</p>
      <div className="flex gap-2">
        <div className="flex min-w-0 flex-1 overflow-hidden rounded-lg border border-[var(--line-strong)] bg-[var(--card)] focus-within:border-[var(--brand)]">
          <input
            inputMode="numeric"
            className="num min-w-0 flex-1 bg-transparent px-3 py-2 text-base outline-none"
            placeholder={t.sellerPricePh}
            value={v}
            onChange={(e) => setV(e.target.value)}
          />
          <select aria-label={t.currency} className="border-l border-[var(--line)] bg-[var(--bg-elev)] px-2 text-base font-semibold outline-none" value={c} onChange={(e) => setC(e.target.value as Currency)}>
            {CURRENCIES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-accent px-4 py-2" disabled={!amount} onClick={() => onSet({ amount, currency: c })}>
          {t.checkPrice.split(" ")[0]}
        </button>
      </div>
    </div>
  );
}

function track(name: string, scanId: number, data: Record<string, unknown>) {
  return fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, scanId, data }),
  }).catch(() => {});
}

function Feedback({ scanId, t }: { scanId: number; t: Dict }) {
  const [sent, setSent] = useState<string | null>(null);
  const [paid, setPaid] = useState("");
  const [paidSent, setPaidSent] = useState(false);
  const opts = [
    ["accurate", t.fbAccurate, <ThumbsUp key="u" className="h-4 w-4" />],
    ["too_high", t.fbTooHigh, <ArrowUp key="h" className="h-4 w-4" />],
    ["too_low", t.fbTooLow, <ArrowDown key="l" className="h-4 w-4" />],
  ] as const;
  return (
    <section className="card space-y-5 p-5 sm:p-6">
      <div>
        <p className="text-sm font-semibold">{t.wasHelpful}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {opts.map(([v, label, icon]) => (
            <button
              key={v}
              disabled={!!sent && sent !== v}
              className={`btn flex-col gap-1.5 px-1.5 py-2.5 text-xs sm:flex-row sm:gap-2 sm:px-2 sm:text-sm ${sent === v ? "btn-primary" : "btn-ghost"}`}
              onClick={() => {
                setSent(v);
                track("feedback", scanId, { value: v });
              }}
            >
              {icon} {label}
            </button>
          ))}
        </div>
        {sent && <p className="mt-2 text-xs text-[var(--good)]">{t.thanks}</p>}
      </div>
      <div>
        <p className="text-sm font-semibold">{t.paidQ}</p>
        {paidSent ? (
          <p className="mt-3 text-xs text-[var(--good)]">{t.thanks}</p>
        ) : (
          <div className="mt-3 flex gap-2">
            <input className="input num py-2" inputMode="numeric" placeholder="150 000 UZS" value={paid} onChange={(e) => setPaid(e.target.value)} />
            <button
              className="btn btn-ghost px-4 py-2 text-sm"
              disabled={!paid}
              onClick={() => {
                setPaidSent(true);
                track("paid_price", scanId, { amount: Number(paid.replace(/[^\d.]/g, "")), currency: "UZS" });
              }}
            >
              {t.send}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function Plans({ scanId, t, onChoose }: { scanId: number; t: Dict; onChoose?: () => void }) {
  const plans = [
    { id: "24h", label: t.plan24, price: "$1.99" },
    { id: "7d", label: t.plan7, price: "$4.99", featured: true },
    { id: "premium", label: t.planPremium, price: "$9.99" },
  ];
  return (
    <section className="card overflow-hidden">
      <div className="border-b border-[var(--line)] bg-[var(--bg-elev)] px-5 py-4 sm:px-6">
        <p className="font-semibold">{t.plansTitle}</p>
        <p className="text-sm text-[var(--muted)]">{t.plansSub}</p>
      </div>
      <div className="p-4 sm:p-6">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {plans.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                track("plan_click", scanId, { plan: p.id, source: "result" });
                onChoose?.();
              }}
              className={`relative flex flex-col justify-between rounded-xl border p-2.5 text-left transition hover:-translate-y-0.5 sm:p-3 hover:shadow-[var(--shadow)] ${
                p.featured ? "border-[var(--brand)] bg-[var(--brand-soft)]" : "border-[var(--line)] bg-[var(--card)]"
              }`}
            >
              <p className="text-[11px] font-medium text-[var(--muted)]">{p.label}</p>
              <p className="num mt-1 text-lg font-semibold sm:text-xl">{p.price}</p>
              <p className={`mt-2 text-xs font-semibold ${p.featured ? "text-[var(--brand)]" : "text-[var(--fg-2)]"}`}>{t.planChoose} →</p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
