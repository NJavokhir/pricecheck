"use client";

import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { CircleCheck, LoaderCircle, Plus } from "lucide-react";
import { Header } from "./header";
import { useI18n } from "./i18n-provider";
import { UserMenu } from "./user-menu";
import { PAY_METHODS, PLANS, type PlanId } from "@/lib/plans";
import { CURRENCIES, type Currency } from "@/lib/categories";
import type { Dict } from "@/lib/i18n";
import type { SessionUser } from "@/lib/auth";

export type PassRow = {
  id: number;
  code: string;
  plan: PlanId;
  amount: string;
  currency: string;
  amount_usd: string;
  method: string;
  country: string | null;
  activated_at: string | null;
  expires_at: string | null;
  created_at: string;
  device_count: number;
  sold_by_email: string | null;
  sold_by_name: string | null;
};

const PLAN_LABEL: Record<PlanId, keyof Dict> = { "24h": "plan24", "7d": "plan7", premium: "planPremium" };

function suggestedAmount(plan: PlanId, currency: Currency, rates: Record<string, number> | null) {
  const usd = PLANS[plan].usd;
  if (currency === "USD" || !rates) return String(usd);
  const v = (usd * rates.USD) / rates[currency];
  return currency === "UZS" ? String(Math.round(v / 1000) * 1000) : String(Math.round(v * 10) / 10);
}

export function SellApp({ user }: { user: SessionUser }) {
  const { t } = useI18n();
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [plan, setPlan] = useState<PlanId>("7d");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [amount, setAmount] = useState(String(PLANS["7d"].usd));
  const [method, setMethod] = useState<string>("cash");
  const [country, setCountry] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [created, setCreated] = useState<{ code: string; qr: string; url: string; plan: PlanId } | null>(null);
  const [passes, setPasses] = useState<PassRow[]>([]);

  const load = useCallback(async () => {
    const r = await fetch("/api/passes");
    if (r.ok) setPasses((await r.json()).passes);
  }, []);

  useEffect(() => {
    fetch("/api/rates")
      .then((r) => r.json())
      .then(setRates)
      .catch(() => {});
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  function pickPlan(p: PlanId) {
    setPlan(p);
    setAmount(suggestedAmount(p, currency, rates));
  }
  function pickCurrency(c: Currency) {
    setCurrency(c);
    setAmount(suggestedAmount(plan, c, rates));
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const res = await fetch("/api/passes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan, amount: Number(amount.replace(/[^\d.]/g, "")), currency, method, country }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setErr(data.error ?? t.error);
      return;
    }
    const url = `${window.location.origin}/?code=${data.pass.code}`;
    const qr = await QRCode.toDataURL(url, { width: 480, margin: 1 });
    setCreated({ code: data.pass.code, qr, url, plan });
    setCountry("");
    load();
  }

  const totalUsd = passes.reduce((s, p) => s + Number(p.amount_usd), 0);

  return (
    <div className="flex min-h-full flex-col">
      <Header showCurrency={false} width="max-w-2xl" />
      <UserMenu user={user} current="sell" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6 sm:px-6">
        <h1 className="mb-4 text-2xl font-semibold tracking-tight">{t.sell}</h1>

        {created ? (
          <div className="card-elev fade-up p-5 text-center sm:p-6">
            <p className="flex items-center justify-center gap-2 text-sm font-medium text-[var(--good)]">
              <CircleCheck className="h-4 w-4 shrink-0" /> {t.passCreated}
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={created.qr} alt={created.code} className="mx-auto mt-4 aspect-square w-full max-w-64 rounded-xl bg-white p-2" />
            <p className="num mt-4 text-3xl font-semibold tracking-wider">{created.code}</p>
            <p className="mt-1 text-sm text-[var(--muted)]">{t[PLAN_LABEL[created.plan]]}</p>
            <button onClick={() => setCreated(null)} className="btn btn-primary btn-lg mt-6 w-full">
              <Plus className="h-5 w-5" /> {t.newSale}
            </button>
          </div>
        ) : (
          <form onSubmit={create} className="card space-y-5 p-5 sm:p-6">
            <div>
              <label className="label">{t.plan}</label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(PLANS) as PlanId[]).map((p) => (
                  <button
                    type="button"
                    key={p}
                    onClick={() => pickPlan(p)}
                    className={`flex flex-col justify-between rounded-xl border-2 p-2.5 text-left sm:p-3 ${plan === p ? "border-[var(--brand)] bg-[var(--brand-soft)]" : "border-[var(--line)]"}`}
                  >
                    <p className="text-xs font-semibold text-[var(--fg-2)]">{t[PLAN_LABEL[p]]}</p>
                    <p className="num mt-1 text-lg font-semibold">${PLANS[p].usd}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label" htmlFor="amount">
                {t.amountReceived}
              </label>
              <div className="flex overflow-hidden rounded-xl border border-[var(--line-strong)] bg-[var(--card)] focus-within:border-[var(--brand)]">
                <input
                  id="amount"
                  className="num min-w-0 flex-1 bg-transparent px-4 py-3 text-xl font-semibold outline-none"
                  inputMode="decimal"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <select
                  aria-label={t.currency}
                  className="border-l border-[var(--line)] bg-[var(--bg-elev)] px-3 text-base font-semibold outline-none"
                  value={currency}
                  onChange={(e) => pickCurrency(e.target.value as Currency)}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="label">{t.method}</label>
              <div className="flex flex-wrap gap-2">
                {PAY_METHODS.map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setMethod(m)}
                    className={`pill px-3.5 py-2 text-sm ${method === m ? "bg-[var(--brand)] text-white" : "bg-[var(--bg-elev)] text-[var(--fg-2)] ring-1 ring-[var(--line)]"}`}
                  >
                    {t[`method_${m}` as keyof Dict]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label" htmlFor="country">
                {t.touristCountry}
              </label>
              <input id="country" className="input" placeholder="Germany, Korea, ..." value={country} onChange={(e) => setCountry(e.target.value)} />
            </div>

            {err && <p className="text-sm text-[var(--bad)]">{err}</p>}
            <button className="btn btn-primary btn-lg w-full" disabled={busy || !amount}>
              {busy && <LoaderCircle className="h-5 w-5 animate-spin" />}
              {t.createPass}
            </button>
          </form>
        )}

        <section className="mt-8">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-semibold">{t.mySales}</h2>
            <span className="num text-sm text-[var(--muted)]">
              {passes.length} · ${totalUsd.toFixed(2)}
            </span>
          </div>
          <PassList passes={passes} t={t} showSeller={user.role === "admin"} />
        </section>
      </main>
    </div>
  );
}

export function PassList({ passes, t, showSeller }: { passes: PassRow[]; t: Dict; showSeller?: boolean }) {
  if (!passes.length) return <p className="text-sm text-[var(--muted)]">—</p>;
  return (
    <ul className="card divide-y divide-[var(--line)]">
      {passes.map((p) => (
        <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
          <div className="min-w-0">
            <p className="num font-semibold">
              {p.code} <span className="font-normal text-[var(--muted)]">· {t[PLAN_LABEL[p.plan]]}</span>
            </p>
            <p className="break-words text-xs text-[var(--muted)]">
              {new Date(p.created_at).toLocaleString()} · {t[`method_${p.method}` as keyof Dict] ?? p.method}
              {p.country ? ` · ${p.country}` : ""}
              {showSeller && p.sold_by_email ? ` · ${p.sold_by_name || p.sold_by_email}` : ""}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="num font-semibold">
              {Number(p.amount).toLocaleString()} {p.currency}
            </p>
            <p className={`text-xs ${p.activated_at ? "text-[var(--good)]" : "text-[var(--muted)]"}`}>{p.activated_at ? `✓ ${t.activated}` : "—"}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
