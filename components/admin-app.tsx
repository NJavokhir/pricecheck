"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "./header";
import { useI18n } from "./i18n-provider";
import { UserMenu } from "./user-menu";
import { ItemList } from "./contribute-app";
import { formatUzs } from "@/lib/client-utils";
import type { SessionUser } from "@/lib/auth";

type Stats = {
  counts: { items: number; prices: number; sellers: number; scans: number; scans_24h: number; avg_scan_ms: number | null };
  byCategory: { category: string; n: number }[];
  plans: { plan: string; n: number }[];
  feedback: { value: string; n: number }[];
  confidence: { confidence: string; n: number }[];
  sales: { passes: number; revenue_usd: number; activated: number };
  funnel: { devices: number; paywall: number; plan_click: number; paid: number };
  salesByPlan: { plan: string; n: number; usd: number }[];
  salesByMethod: { method: string; n: number }[];
  recentScans: {
    id: number;
    image_url: string;
    created_at: string;
    lang: string;
    title: string | null;
    duration_ms: number | null;
    seller_price: number | null;
    seller_currency: string | null;
    price: { low: number; high: number; confidence: string; basis: string } | null;
    feedback: Record<string, unknown> | null;
  }[];
};

export function AdminApp({ user }: { user: SessionUser }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<"stats" | "items" | "users">("stats");
  const [stats, setStats] = useState<Stats | null>(null);
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState<{ id: number; email: string; name: string | null; role: string; items: number }[]>([]);
  const [nu, setNu] = useState({ email: "", password: "", name: "", role: "contributor" });
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const [s, i, u] = await Promise.all([fetch("/api/admin/stats"), fetch("/api/items"), fetch("/api/admin/users")]);
    if (s.ok) setStats(await s.json());
    if (i.ok) setItems((await i.json()).items);
    if (u.ok) setUsers((await u.json()).users);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function addUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(nu) });
    const data = await res.json();
    setMsg(res.ok ? `✓ ${data.user.email}` : data.error);
    if (res.ok) {
      setNu({ email: "", password: "", name: "", role: "contributor" });
      load();
    }
  }

  return (
    <div className="flex min-h-full flex-col">
      <Header showCurrency={false} width="max-w-2xl" />
      <UserMenu user={user} current="admin" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6 sm:px-6">
        <div className="mb-4 flex gap-1 rounded-xl bg-[var(--card)] p-1 ring-1 ring-[var(--line)]">
          {(["stats", "items", "users"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`min-w-0 flex-auto rounded-lg px-1 py-2.5 text-xs font-semibold min-[380px]:text-sm ${tab === k ? "bg-[var(--brand)] text-white" : "text-[var(--muted)]"}`}
            >
              {k === "stats" ? t.stats : k === "items" ? t.items : t.users}
            </button>
          ))}
        </div>

        {tab === "stats" && stats && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Tile label={t.items} value={stats.counts.items} goal={100} />
              <Tile label={t.prices} value={stats.counts.prices} goal={300} />
              <Tile label={t.sellers} value={stats.counts.sellers} goal={20} />
              <Tile label={t.scans} value={stats.counts.scans} sub={`24h: ${stats.counts.scans_24h} · ~${((stats.counts.avg_scan_ms ?? 0) / 1000).toFixed(1)}s`} />
            </div>
            <div className="card p-4">
              <h3 className="mb-3 font-bold">{t.sales}</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 [&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1">
                <Tile label={t.revenue} value={Math.round(stats.sales.revenue_usd * 100) / 100} sub="USD" />
                <Tile label={t.passesSold} value={stats.sales.passes} />
                <Tile label={t.activated} value={stats.sales.activated} />
              </div>
              <h4 className="mb-2 mt-4 text-sm font-semibold">{t.funnel}</h4>
              <Funnel
                rows={[
                  [t.f_devices, stats.funnel.devices],
                  [t.f_paywall, stats.funnel.paywall],
                  [t.f_planClick, stats.funnel.plan_click],
                  [t.f_paid, stats.funnel.paid],
                ]}
              />
            </div>
            <Breakdown title={`${t.sales} · ${t.plan}`} rows={stats.salesByPlan.map((r) => [`${r.plan} ($${r.usd.toFixed(2)})`, r.n])} />
            <Breakdown title={t.method} rows={stats.salesByMethod.map((r) => [r.method, r.n])} />
            <Breakdown title={t.category} rows={stats.byCategory.map((r) => [r.category, r.n])} />
            <Breakdown title={t.planInterest} rows={stats.plans.map((r) => [r.plan, r.n])} />
            <Breakdown title={t.wasHelpful} rows={stats.feedback.map((r) => [r.value, r.n])} />
            <Breakdown title={t.confidence} rows={stats.confidence.map((r) => [r.confidence, r.n])} />
            <div className="card p-4">
              <h3 className="mb-2 font-bold">{t.recentScans}</h3>
              <ul className="space-y-2">
                {stats.recentScans.map((s) => (
                  <li key={s.id} className="flex gap-3 text-xs">
                    {s.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.image_url} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" loading="lazy" />
                    ) : (
                      <div className="h-12 w-12 shrink-0 rounded-lg bg-[var(--line)]" />
                    )}
                    <div className="min-w-0 break-words">
                      <p className="font-semibold">{s.title ?? "—"}</p>
                      <p className="text-[var(--muted)]">
                        {s.price ? `${formatUzs(s.price.low)} – ${formatUzs(s.price.high)} · ${s.price.confidence}` : ""}
                        {s.seller_price ? ` · seller ${s.seller_price} ${s.seller_currency}` : ""}
                      </p>
                      <p className="text-[var(--muted)]">
                        {new Date(s.created_at).toLocaleString()} · {s.lang} · {s.duration_ms ? `${(s.duration_ms / 1000).toFixed(1)}s` : ""}
                        {feedbackText(s.feedback)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "items" && <ItemList items={items} onChange={load} t={t} admin />}

        {tab === "users" && (
          <div className="space-y-4">
            <form onSubmit={addUser} className="card space-y-3 p-4">
              <h3 className="font-bold">{t.addUser}</h3>
              <input className="input" type="email" placeholder={t.email} required value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} />
              <input className="input" placeholder={t.name} value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} />
              <input className="input" placeholder={`${t.password} (6+)`} required minLength={6} value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} />
              <select className="input" value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}>
                <option value="contributor">contributor</option>
                <option value="admin">admin</option>
              </select>
              <button className="btn btn-primary w-full">{t.addUser}</button>
              {msg && <p className="text-sm">{msg}</p>}
            </form>
            <ul className="space-y-2">
              {users.map((u) => (
                <li key={u.id} className="card flex flex-wrap justify-between gap-x-3 gap-y-1 p-3 text-sm">
                  <span className="min-w-0 break-words">
                    <b>{u.name || u.email}</b>
                    {u.name && <span className="block break-all text-[var(--muted)]">{u.email}</span>}
                  </span>
                  <span className="text-[var(--muted)]">
                    {u.role} · {u.items} {t.items.toLowerCase()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  );
}

/** {"feedback":{"value":"accurate"},"paid_price":{"amount":1200000,"currency":"UZS"}} -> " · accurate · paid 1 200 000 UZS" */
function feedbackText(f: Record<string, unknown> | null) {
  if (!f) return "";
  const paid = f.paid_price as { amount?: number; currency?: string } | undefined;
  return [(f.feedback as { value?: string } | undefined)?.value ?? "", paid?.amount ? `paid ${paid.amount.toLocaleString("ru-RU")} ${paid.currency ?? ""}` : ""]
    .filter(Boolean)
    .map((s) => ` · ${s}`)
    .join("");
}

function Funnel({ rows }: { rows: [string, number][] }) {
  const top = Math.max(1, rows[0]?.[1] ?? 1);
  return (
    <ul className="space-y-1.5">
      {rows.map(([label, n], i) => (
        <li key={label} className="text-xs">
          <div className="mb-0.5 flex justify-between">
            <span>{label}</span>
            <span className="num font-semibold">
              {n}
              {i > 0 && rows[i - 1][1] > 0 ? <span className="ml-1 font-normal text-[var(--muted)]">({Math.round((n / rows[i - 1][1]) * 100)}%)</span> : null}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--line)]">
            <div className="h-2 rounded-full bg-[var(--brand)]" style={{ width: `${(n / top) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Tile({ label, value, goal, sub }: { label: string; value: number; goal?: number; sub?: string }) {
  return (
    <div className="card min-w-0 p-3">
      <p className="text-xs text-[var(--muted)]">{label}</p>
      <p className="text-2xl font-extrabold">{value}</p>
      {goal && (
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--line)]">
          <div className="h-full bg-[var(--brand)]" style={{ width: `${Math.min(100, (value / goal) * 100)}%` }} />
        </div>
      )}
      {goal && <p className="mt-1 text-[11px] text-[var(--muted)]">/ {goal}</p>}
      {sub && <p className="mt-1 text-[11px] text-[var(--muted)]">{sub}</p>}
    </div>
  );
}

function Breakdown({ title, rows }: { title: string; rows: [string, number][] }) {
  if (!rows.length) return null;
  const max = Math.max(...rows.map((r) => r[1]));
  return (
    <div className="card p-4">
      <h3 className="mb-2 text-sm font-bold">{title}</h3>
      <ul className="space-y-1.5">
        {rows.map(([k, n]) => (
          <li key={k} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-2 text-xs">
            <span className="truncate">{k}</span>
            <span className="h-2 rounded-full bg-[var(--brand)]" style={{ width: `${(n / max) * 100}%` }} />
            <span className="text-right font-semibold">{n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
