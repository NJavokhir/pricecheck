"use client";

import { useEffect, useState } from "react";
import { Check, CircleCheck, CreditCard, ExternalLink, Infinity as InfinityIcon, KeyRound, LoaderCircle, Lock, Send, UserRound, X } from "lucide-react";
import { useI18n } from "./i18n-provider";
import { FREE_SCANS, PLANS, type PlanId } from "@/lib/plans";
import { format, type Dict } from "@/lib/i18n";

export type AccessState =
  | { unlimited: true; reason: "team" | "pass"; pass?: { code: string; plan: string; expiresAt: string } }
  | { unlimited: false; used: number; freeLimit: number; freeLeft: number };

export type AccessInfo = { access: AccessState; payLink: string | null; payTelegram: string | null; stripe?: { test: boolean } | null };

export function track(name: string, data: Record<string, unknown>, scanId?: number) {
  return fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, scanId, data }),
  }).catch(() => {});
}

export async function redeemCode(code: string): Promise<{ ok: true; expiresAt: string } | { ok: false; error: string }> {
  const res = await fetch("/api/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
  return res.json();
}

export function fmtDate(iso: string, lang: string) {
  return new Date(iso).toLocaleString(lang === "uz" ? "uz-UZ" : lang === "ru" ? "ru-RU" : "en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AccessBadge({ info }: { info: AccessInfo | null }) {
  const { t, lang } = useI18n();
  if (!info) return null;
  const a = info.access;
  if (a.unlimited) {
    return (
      <span className="pill bg-[var(--good-soft)] text-[var(--good)]">
        <InfinityIcon className="h-3.5 w-3.5" />
        {a.reason === "team" ? t.teamAccess : format(t.passActive, { date: fmtDate(a.pass!.expiresAt, lang) })}
      </span>
    );
  }
  return (
    <span className={`pill ${a.freeLeft > 0 ? "bg-[var(--brand-soft)] text-[var(--brand)]" : "bg-[var(--warn-soft)] text-[var(--warn)]"}`}>
      {a.freeLeft > 0 ? format(t.freeLeft, { n: a.freeLeft }) : t.freeNone}
    </span>
  );
}

const PLAN_META: { id: PlanId; label: keyof Dict; desc: keyof Dict; featured?: boolean }[] = [
  { id: "24h", label: "plan24", desc: "plan24d" },
  { id: "7d", label: "plan7", desc: "plan7d", featured: true },
  { id: "premium", label: "planPremium", desc: "planPremiumD" },
];

export function Paywall({
  open,
  info,
  limitReached,
  scanId,
  onClose,
  onActivated,
  initialPlan = "7d",
}: {
  initialPlan?: PlanId;
  open: boolean;
  info: AccessInfo | null;
  limitReached: boolean;
  scanId?: number;
  onClose: () => void;
  onActivated: () => void;
}) {
  const { t, lang } = useI18n();
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function payCard() {
    setPaying(true);
    setMsg(null);
    track("checkout_start", { plan, source: limitReached ? "paywall" : "upsell" }, scanId);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, lang }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error();
      window.location.href = data.url;
    } catch {
      setPaying(false);
      setMsg({ ok: false, text: t.error });
    }
  }

  async function activate() {
    if (!code.trim()) return;
    setBusy(true);
    setMsg(null);
    const r = await redeemCode(code);
    setBusy(false);
    if (r.ok) {
      setMsg({ ok: true, text: format(t.codeOk, { date: fmtDate(r.expiresAt, lang) }) });
      setTimeout(onActivated, 1200);
    } else {
      setMsg({ ok: false, text: t[`codeErr_${r.error}` as keyof Dict] ?? t.codeErr_not_found });
    }
  }

  const selected = PLANS[plan];
  const planLabel = t[PLAN_META.find((p) => p.id === plan)!.label];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="fade-up max-h-[92dvh] overscroll-contain w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[var(--card)] shadow-[var(--shadow-lg)] sm:rounded-3xl"
      >
        <div className="relative border-b border-[var(--line)] px-5 pb-5 pt-6 sm:px-6">
          <button onClick={onClose} aria-label={t.close} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--bg)]">
            <X className="h-4 w-4" />
          </button>
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
            <InfinityIcon className="h-6 w-6" />
          </span>
          <h2 className="mt-4 pr-8 text-xl font-semibold tracking-tight">
            {limitReached ? format(t.paywallTitle, { n: FREE_SCANS }) : t.getPass}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">{t.paywallSub}</p>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="grid grid-cols-3 gap-2">
            {PLAN_META.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setPlan(p.id);
                  track("plan_click", { plan: p.id, source: limitReached ? "paywall" : "upsell" }, scanId);
                }}
                className={`relative flex flex-col justify-start rounded-2xl border-2 p-2.5 pt-3.5 text-left sm:p-3 transition ${
                  plan === p.id ? "border-[var(--brand)] bg-[var(--brand-soft)]" : "border-[var(--line)] hover:border-[var(--line-strong)]"
                }`}
              >
                {p.featured && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--brand)] px-2 py-0.5 text-[10px] font-bold text-white">
                    {t.mostPopular}
                  </span>
                )}
                <p className="text-xs font-semibold text-[var(--fg-2)]">{t[p.label]}</p>
                <p className="num mt-1 text-lg font-semibold sm:text-xl">${PLANS[p.id].usd}</p>
                <p className="mt-1 text-[11px] leading-tight text-[var(--muted)]">{t[p.desc]}</p>
              </button>
            ))}
          </div>

          {info?.stripe && (
            <div>
              <button onClick={payCard} disabled={paying} className="btn btn-primary btn-lg w-full">
                {paying ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <CreditCard className="h-5 w-5" />}
                {paying ? t.redirecting : `${t.payCard} · $${selected.usd}`}
              </button>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-[var(--muted)]">
                <Lock className="h-3 w-3" /> {t.secureStripe}
              </p>
            </div>
          )}

          {!info?.stripe && (
          <div>
            <p className="section-title">{t.howToPay}</p>
            <div className="mt-3 space-y-2.5">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-4">
                <div className="flex gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--card)] text-[var(--brand)] ring-1 ring-[var(--line)]">
                    <UserRound className="h-4 w-4" />
                  </span>
                  <p className="text-sm text-[var(--fg-2)]">{t.payTeam}</p>
                </div>
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[var(--card)] px-4 py-3 ring-1 ring-[var(--line)]">
                  <span className="text-xs text-[var(--muted)]">{t.showToTeam}</span>
                  <span className="num text-base font-semibold">
                    {planLabel} · ${selected.usd}
                  </span>
                </div>
              </div>

              {info?.payLink && (
                <div className="rounded-2xl border border-[var(--line)] p-4">
                  <a
                    href={info.payLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track("pay_link_click", { plan }, scanId)}
                    className="btn btn-accent w-full"
                  >
                    <CreditCard className="h-4 w-4" /> {t.payOnline} · ${selected.usd} <ExternalLink className="h-3.5 w-3.5 opacity-70" />
                  </a>
                  <p className="mt-2 text-xs text-[var(--muted)]">{t.payOnlineHint}</p>
                  {info.payTelegram && (
                    <a
                      href={`https://t.me/${info.payTelegram.replace(/^@/, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand)]"
                    >
                      <Send className="h-3.5 w-3.5" /> @{info.payTelegram.replace(/^@/, "")}
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
          )}

          <details className="group text-center">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 py-2 text-xs font-medium text-[var(--muted)] hover:text-[var(--fg)]">
              <KeyRound className="h-3.5 w-3.5" /> {t.haveCode}
            </summary>
            <div className="mt-3 flex gap-2 text-left">
              <input
                id="pass-code"
                className="input num uppercase"
                placeholder="PC-XXXXXX"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && activate()}
              />
              <button className="btn btn-primary px-4" disabled={busy || !code.trim()} onClick={activate}>
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : t.activate}
              </button>
            </div>
          </details>
          {msg && (
            <p className={`flex items-center justify-center gap-1.5 text-sm ${msg.ok ? "text-[var(--good)]" : "text-[var(--bad)]"}`}>
              {msg.ok && <CircleCheck className="h-4 w-4" />} {msg.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** Landing-page pricing section: Free + three passes. */
export function PricingSection({ info, onChoose, onStartFree }: { info: AccessInfo | null; onChoose: (plan: PlanId) => void; onStartFree: () => void }) {
  const { t } = useI18n();
  const a = info?.access;
  const activePlan = a?.unlimited && a.reason === "pass" ? a.pass?.plan : null;

  const cards: { id: PlanId | "free"; name: string; price: string; desc: string; perDay?: number; feats: string[]; featured?: boolean }[] = [
    { id: "free", name: t.planFree, price: "$0", desc: format(t.featFree1, { n: FREE_SCANS }), feats: [format(t.featFree1, { n: FREE_SCANS }), t.featFair, t.featNegotiate] },
    { id: "24h", name: t.plan24, price: `$${PLANS["24h"].usd}`, desc: t.plan24d, perDay: PLANS["24h"].usd, feats: [t.plan24d, t.featFair, t.featNegotiate, t.featSimilar] },
    { id: "7d", name: t.plan7, price: `$${PLANS["7d"].usd}`, desc: t.plan7d, perDay: PLANS["7d"].usd / 7, featured: true, feats: [t.plan7d, t.featFair, t.featNegotiate, t.featSimilar, t.featDevices] },
    { id: "premium", name: t.planPremium, price: `$${PLANS.premium.usd}`, desc: t.planPremiumD, perDay: PLANS.premium.usd / 30, feats: [t.planPremiumD, t.featFair, t.featNegotiate, t.featSimilar, t.featDevices, t.featLong] },
  ];

  return (
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6 lg:py-20">
      <div className="max-w-2xl">
        <p className="section-title">{t.pricing}</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight">{t.pricingTitle}</h2>
        <p className="mt-2 text-[15px] text-[var(--muted)]">{t.pricingSub}</p>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const isActive = c.id === activePlan || (c.id === "free" && a && !a.unlimited && a.freeLeft > 0);
          return (
            <div
              key={c.id}
              className={`relative flex flex-col rounded-2xl border p-5 transition ${
                c.featured ? "border-[var(--brand)] bg-[var(--card)] shadow-[var(--shadow-lg)] ring-1 ring-[var(--brand)]" : "border-[var(--line)] bg-[var(--card)]"
              }`}
            >
              {c.featured && (
                <span className="absolute -top-3 left-5 rounded-full bg-[var(--brand)] px-2.5 py-0.5 text-[11px] font-bold text-white">{t.mostPopular}</span>
              )}
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{c.name}</p>
                {isActive && <span className="pill bg-[var(--good-soft)] text-[11px] text-[var(--good)]">{t.yourPlan}</span>}
              </div>
              <p className="num mt-3 text-4xl font-semibold tracking-tight">{c.price}</p>
              <p className="mt-1 h-4 text-xs text-[var(--muted)]">
                {c.perDay ? format(t.perDay, { v: c.perDay.toFixed(2) }) : ""}
              </p>
              <ul className="mt-5 flex-1 space-y-2.5 text-sm text-[var(--fg-2)]">
                {c.feats.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className={`mt-0.5 h-4 w-4 shrink-0 ${c.featured ? "text-[var(--brand)]" : "text-[var(--good)]"}`} strokeWidth={2.5} />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => {
                  if (c.id === "free") return onStartFree();
                  track("plan_click", { plan: c.id, source: "pricing" });
                  onChoose(c.id);
                }}
                disabled={c.id !== "free" && c.id === activePlan}
                className={`btn mt-6 w-full ${c.featured ? "btn-primary" : "btn-ghost"}`}
              >
                {c.id === "free" ? t.startFree : `${t.planChoose} · ${c.price}`}
              </button>
              {c.id !== "free" && <p className="mt-2 text-center text-[11px] text-[var(--muted)]">{t.oneTime}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
