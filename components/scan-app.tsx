"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  Clock,
  HandCoins,
  ImageUp,
  LoaderCircle,
  Lock,
  LogIn,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  ScanSearch,
  Send,
  Sparkles,
  TriangleExclamationPoint,
} from "lucide-react";
import { Header, LogoMark } from "./header";
import { useI18n } from "./i18n-provider";
import { PriceScale, ResultView, type ScanResponse } from "./result-view";
import type { PlanId } from "@/lib/plans";
import { AccessBadge, Paywall, PricingSection, fmtDate, redeemCode, track, type AccessInfo } from "./paywall";
import { resizeImage } from "@/lib/client-utils";
import { CURRENCIES, type Currency } from "@/lib/categories";
import { format, type Dict } from "@/lib/i18n";
import { CONTACT } from "@/lib/contact";

type Stage = "idle" | "ready" | "loading" | "result" | "error";

export function ScanApp() {
  const { t, lang, currency } = useI18n();
  const [stage, setStage] = useState<Stage>("idle");
  const [file, setFile] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sellerPrice, setSellerPrice] = useState("");
  const [sellerCurrency, setSellerCurrency] = useState<Currency>("UZS");
  const [result, setResult] = useState<ScanResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [step, setStep] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [accessInfo, setAccessInfo] = useState<AccessInfo | null>(null);
  const [paywall, setPaywall] = useState<{ open: boolean; limit: boolean; plan?: PlanId }>({ open: false, limit: false });
  const [toast, setToast] = useState<string | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const refreshAccess = useCallback(() => {
    return fetch("/api/access")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: AccessInfo | null) => d && setAccessInfo(d))
      .catch(() => {});
  }, []);

  // Load quota/pass status; activate a pass from a QR link (?code=PC-XXXXXX).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const checkout = params.get("checkout");
    const sessionId = params.get("session_id");
    if (checkout || code) window.history.replaceState(null, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (checkout === "cancel") setToast(t.payCancelled);
    if (checkout === "success" && sessionId) {
      setToast(t.payConfirming);
      fetch("/api/checkout/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) })
        .then((r) => r.json())
        .then((r) => {
          setToast(r.ok ? format(t.codeOk, { date: fmtDate(r.expiresAt, lang) }) : r.error === "not_paid" ? t.payNotPaid : (t[`codeErr_${r.error}` as keyof Dict] ?? t.error));
          refreshAccess();
        })
        .catch(() => setToast(t.error));
      return;
    }
    if (!code) {
      refreshAccess();
      return;
    }
    redeemCode(code).then((r) => {
      setToast(r.ok ? format(t.codeOk, { date: fmtDate(r.expiresAt, lang) }) : (t[`codeErr_${r.error}` as keyof Dict] ?? t.codeErr_not_found));
      refreshAccess();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (stage !== "loading") return;
    const a = setTimeout(() => setStep(1), 2600);
    const b = setTimeout(() => setStep(2), 6200);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [stage]);

  async function onPick(f: File | undefined | null) {
    if (!f || !f.type.startsWith("image/")) return;
    const small = await resizeImage(f);
    setFile(small);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(small));
    setErrorMsg("");
    setStage("ready");
  }

  async function submit() {
    if (!file) return;
    const a = accessInfo?.access;
    if (a && !a.unlimited && a.freeLeft <= 0) {
      setPaywall({ open: true, limit: true });
      track("paywall_view", { source: "precheck" });
      return;
    }
    setStep(0);
    setStage("loading");
    const fd = new FormData();
    fd.append("image", file, "photo.jpg");
    fd.append("lang", lang);
    const sp = Number(sellerPrice.replace(/[^\d.]/g, ""));
    if (sp > 0) {
      fd.append("sellerPrice", String(sp));
      fd.append("sellerCurrency", sellerCurrency);
    }
    try {
      const res = await fetch("/api/scan", { method: "POST", body: fd });
      const data = await res.json();
      if (res.status === 402) {
        if (data.access) setAccessInfo((prev) => (prev ? { ...prev, access: data.access } : prev));
        setStage("ready");
        setPaywall({ open: true, limit: true });
        return;
      }
      if (res.status === 429) throw new Error(t.limit);
      if (!res.ok) throw new Error(t.error);
      if (data.access) setAccessInfo((prev) => (prev ? { ...prev, access: data.access } : { access: data.access, payLink: null, payTelegram: null }));
      setResult({ ...data, sellerPrice: sp > 0 ? { amount: sp, currency: sellerCurrency } : null });
      setStage("result");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : t.error);
      setStage("error");
    }
  }

  function reset() {
    setStage("idle");
    setFile(null);
    setPreview(null);
    setResult(null);
    setSellerPrice("");
    window.scrollTo({ top: 0 });
  }

  const steps = [
    [t.step1, t.step1d],
    [t.step2, t.step2d],
    [t.step3, t.step3d],
  ];

  const scanner = (
    <div className="card-elev overflow-hidden">
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={galleryRef} type="file" accept="image/*" hidden onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ""; }} />

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[var(--line)] px-5 py-3.5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ScanSearch className="h-4 w-4 shrink-0 text-[var(--brand)]" />
          {stage === "loading" ? t.analyzingPhoto : t.dropTitle}
        </div>
        {stage === "ready" || stage === "error" ? (
          <button onClick={reset} className="-my-2 inline-flex items-center py-2 gap-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--fg)]">
            <RotateCcw className="h-3.5 w-3.5" /> {t.retake}
          </button>
        ) : stage === "idle" ? (
          <AccessBadge info={accessInfo} />
        ) : null}
      </div>

      <div className="p-5">
        {stage === "idle" && (
          <>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                onPick(e.dataTransfer.files?.[0]);
              }}
              onClick={() => galleryRef.current?.click()}
              className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition ${
                dragging ? "border-[var(--brand)] bg-[var(--brand-soft)]" : "border-[var(--line-strong)] bg-[var(--bg-elev)] hover:border-[var(--brand)]"
              }`}
            >
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)] transition group-hover:scale-105">
                <ImageUp className="h-7 w-7" strokeWidth={1.75} />
              </div>
              <p className="mt-4 max-w-[16rem] text-sm text-[var(--muted)]">{t.dropHint}</p>
            </div>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              <button onClick={() => cameraRef.current?.click()} className="btn btn-primary btn-lg">
                <Camera className="h-5 w-5" /> {t.takePhoto}
              </button>
              <button onClick={() => galleryRef.current?.click()} className="btn btn-ghost btn-lg">
                <ImageUp className="h-5 w-5" /> {t.fromGallery}
              </button>
            </div>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[var(--muted)]">
              <Lock className="h-3.5 w-3.5 shrink-0" /> {t.privacy}
            </p>
          </>
        )}

        {stage !== "idle" && preview && (
          <div className="fade-up">
            <div className="relative overflow-hidden rounded-2xl bg-black/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="" className="aspect-[4/3] w-full object-cover" />
              {stage === "loading" && (
                <>
                  <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--brand-ink)_35%,transparent)]" />
                  <div className="scan-grid" />
                  <div className="scan-line" />
                  {["left-3 top-3 border-l-2 border-t-2", "right-3 top-3 border-r-2 border-t-2", "left-3 bottom-3 border-l-2 border-b-2", "right-3 bottom-3 border-r-2 border-b-2"].map((c) => (
                    <span key={c} className={`absolute h-6 w-6 rounded-[3px] border-white ${c}`} />
                  ))}
                </>
              )}
            </div>

            {stage === "loading" ? (
              <ol className="mt-5 space-y-3.5">
                {steps.map(([title, desc], i) => (
                  <li key={i} className={`flex gap-3 transition ${i > step ? "opacity-40" : ""}`}>
                    <span
                      className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                        i < step ? "bg-[var(--good)] text-white" : i === step ? "bg-[var(--brand-soft)] text-[var(--brand)]" : "bg-[var(--line)] text-[var(--muted)]"
                      }`}
                    >
                      {i < step ? (
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      ) : i === step ? (
                        <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <span className="text-[11px] font-bold">{i + 1}</span>
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{title.replace("…", "")}</p>
                      <p className="text-xs text-[var(--muted)]">{desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="mt-5 space-y-4">
                {stage === "error" && (
                  <div className="flex items-start gap-2 rounded-xl bg-[var(--bad-soft)] p-3 text-sm text-[var(--bad)]">
                    <TriangleExclamationPoint className="mt-0.5 h-4 w-4 shrink-0" />
                    {errorMsg}
                  </div>
                )}
                <div>
                  <label className="label" htmlFor="seller-price">
                    {t.sellerPriceLabel}
                  </label>
                  <div className="flex overflow-hidden rounded-xl border border-[var(--line-strong)] bg-[var(--card)] focus-within:border-[var(--brand)] focus-within:shadow-[0_0_0_4px_var(--brand-ring)]">
                    <input
                      id="seller-price"
                      inputMode="numeric"
                      className="num min-w-0 flex-1 bg-transparent px-3.5 py-3 text-base outline-none"
                      placeholder={t.sellerPricePh}
                      value={sellerPrice}
                      onChange={(e) => setSellerPrice(e.target.value)}
                    />
                    <select
                      aria-label={t.currency}
                      className="border-l border-[var(--line)] bg-[var(--bg-elev)] px-2 text-base font-semibold outline-none sm:px-3"
                      value={sellerCurrency}
                      onChange={(e) => setSellerCurrency(e.target.value as Currency)}
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <button onClick={submit} className="btn btn-primary btn-lg w-full">
                  {t.checkPrice} <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-full flex-col">
      <Header
        nav={
          stage !== "result" ? (
            <>
              <a href="#how" className="hidden text-sm font-medium text-[var(--muted)] hover:text-[var(--fg)] md:inline">
                {t.howItWorks}
              </a>
              <a href="#pricing" className="hidden text-sm font-medium sm:inline text-[var(--muted)] hover:text-[var(--fg)]">
                {t.pricing}
              </a>
            </>
          ) : null
        }
      />

      <main className="flex-1">
        {stage === "result" && result ? (
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
            <ResultView
              data={result}
              preview={preview}
              currency={currency}
              onReset={reset}
              hasPass={!!accessInfo?.access.unlimited}
              onGetPass={() => setPaywall({ open: true, limit: false })}
            />
          </div>
        ) : (
          <>
            <section className="hero-glow relative overflow-hidden border-b border-[var(--line)]">
              <div className="girih pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
              <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-20">
                <div className="fade-up">
                  <span className="pill whitespace-normal border border-[var(--line-strong)] bg-[var(--card)] text-[var(--fg-2)]">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--brand)]" /> {t.eyebrow}
                  </span>
                  <h1 className="mt-5 text-[1.85rem] min-[390px]:text-[2.15rem] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-5xl lg:text-[3.6rem]">
                    {t.heroTitle1}
                    <br />
                    <span className="text-[var(--brand)]">{t.heroTitle2}</span>
                  </h1>
                  <p className="mt-4 max-w-lg text-base leading-relaxed text-[var(--muted)] sm:text-lg">{t.heroSub}</p>
                  <ul className="mt-6 hidden flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--fg-2)] sm:flex">
                    <li className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[var(--accent)]" /> {t.trust1}
                    </li>
                    <li className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-[var(--accent)]" /> {t.trust2}
                    </li>
                    <li className="flex items-center gap-2">
                      <BadgeCheck className="h-4 w-4 text-[var(--accent)]" /> {t.trust3}
                    </li>
                  </ul>
                </div>
                <div className="fade-up [animation-delay:80ms]">{scanner}</div>
              </div>
            </section>

            {stage === "idle" && (
              <>
                <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6 lg:py-20">
                  <p className="section-title">{t.howItWorks}</p>
                  <div className="mt-5 grid gap-4 md:grid-cols-3">
                    <HowCard n={1} icon={<Camera className="h-5 w-5" />} title={t.how1} desc={t.how1d} />
                    <HowCard n={2} icon={<ScanSearch className="h-5 w-5" />} title={t.how2} desc={t.how2d} />
                    <HowCard n={3} icon={<HandCoins className="h-5 w-5" />} title={t.how3} desc={t.how3d} />
                  </div>
                </section>

                <section className="border-y border-[var(--line)] bg-[var(--bg-elev)]">
                  <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
                    <div>
                      <p className="section-title">{t.sampleTitle}</p>
                      <h2 className="mt-3 text-3xl font-semibold tracking-tight">{t.estimatedFair}</h2>
                      <ul className="mt-6 space-y-3 text-[15px] text-[var(--fg-2)]">
                        {[t.fairZone, t.negotiate, t.similar].map((s) => (
                          <li key={s} className="flex items-center gap-3">
                            <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--good-soft)] text-[var(--good)]">
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            </span>
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <SampleCard />
                  </div>
                </section>

                <PricingSection
                  info={accessInfo}
                  onChoose={(plan) => setPaywall({ open: true, limit: false, plan })}
                  onStartFree={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                />
              </>
            )}
          </>
        )}
      </main>

      <Paywall
        key={`${paywall.open}-${paywall.plan ?? ""}`}
        initialPlan={paywall.plan}
        open={paywall.open}
        limitReached={paywall.limit}
        info={accessInfo}
        scanId={result?.scanId}
        onClose={() => setPaywall({ open: false, limit: false })}
        onActivated={() => {
          setPaywall({ open: false, limit: false });
          refreshAccess();
        }}
      />

      {toast && (
        <div className="fade-up fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-2xl bg-[var(--fg)] px-4 py-3 text-sm font-medium text-[var(--bg)] shadow-[var(--shadow-lg)]">
          {toast}
        </div>
      )}

      <footer className="border-t border-[var(--line)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2.5">
            <LogoMark size={22} />
            <span>© {new Date().getFullYear()} PriceCheck</span>
          </div>
          <p className="max-w-md text-xs">{t.disclaimer}</p>
          <Link href="/login" className="inline-flex items-center gap-1.5 self-start py-2 font-medium sm:self-auto text-[var(--fg-2)] hover:text-[var(--brand)]">
            <LogIn className="h-4 w-4" /> {t.login}
          </Link>
        </div>
        <div className="border-t border-[var(--line)]">
          <div className="mx-auto flex max-w-6xl flex-col gap-x-6 px-4 py-3 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:text-xs text-[var(--muted)] sm:px-6">
            <span className="py-2 font-semibold text-[var(--fg-2)]">{t.contactUs}</span>
            <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-2 py-2 hover:text-[var(--brand)] sm:gap-1.5">
              <Mail className="h-3.5 w-3.5" /> {CONTACT.email}
            </a>
            <a href={CONTACT.telegram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 py-2 hover:text-[var(--brand)] sm:gap-1.5">
              <Send className="h-3.5 w-3.5" /> {CONTACT.telegramHandle}
            </a>
            <a href={`tel:${CONTACT.phone}`} className="num inline-flex items-center gap-2 py-2 hover:text-[var(--brand)] sm:gap-1.5">
              <Phone className="h-3.5 w-3.5" /> {CONTACT.phoneDisplay}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function HowCard({ n, icon, title, desc }: { n: number; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">{icon}</span>
        <span className="num text-sm font-semibold text-[var(--muted)] opacity-50">0{n}</span>
      </div>
      <h3 className="mt-5 font-semibold">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{desc}</p>
    </div>
  );
}

function SampleCard() {
  const { t } = useI18n();
  const usd = (v: number) => `$${v}`;
  return (
    <div className="card-elev relative overflow-hidden p-5 sm:p-6">
      <span className="pill absolute right-4 top-4 bg-[var(--bg)] text-[var(--muted)]">{t.sampleBadge}</span>
      <div className="flex items-start gap-4 pt-7 sm:items-center sm:pr-16 sm:pt-0">
        <PlateIllustration />
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--muted)]">{t.yourItem}</p>
          <p className="font-semibold leading-snug">{t.sampleItem}</p>
          <span className="pill mt-1.5 bg-[var(--good-soft)] text-[var(--good)]">
            <span className="h-1.5 w-1.5 rounded-full bg-current" /> {t.conf_high}
          </span>
        </div>
      </div>
      <p className="mt-6 text-sm text-[var(--muted)]">{t.estimatedFair}</p>
      <p className="num text-4xl font-semibold">$8 – $12</p>
      <div className="mt-6">
        <PriceScale low={8} mid={10} high={12} seller={25} verdict="overpriced" fmt={usd} sellerLabel={t.sellerMarker} />
      </div>
      <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-[var(--bad-soft)] px-4 py-3 text-sm font-semibold text-[var(--bad)]">
        <span>{t.sellerSays} $25</span>
        <span className="text-right">{t.verdict_overpriced}</span>
      </div>
    </div>
  );
}

function PlateIllustration() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <circle cx="32" cy="32" r="31" fill="#f3efe4" stroke="#d9d1bd" />
      <circle cx="32" cy="32" r="26" fill="none" stroke="#1f4fd1" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="21" fill="none" stroke="#0e8f86" strokeWidth="1.2" strokeDasharray="3 3" />
      {Array.from({ length: 8 }).map((_, i) => (
        <ellipse key={i} cx="32" cy="18" rx="3.2" ry="7" fill="#1f4fd1" opacity=".85" transform={`rotate(${i * 45} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="5" fill="#c4552d" />
    </svg>
  );
}
