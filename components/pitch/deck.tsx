"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Check, CreditCard, Database, GitCompareArrows, Mail, Minus, Phone as PhoneIcon, QrCode, ScanSearch, Send, Tag, X } from "lucide-react";
import { LogoMark } from "@/components/header";
import { CONTACT } from "@/lib/contact";
import { PLANS } from "@/lib/plans";
import { COPY, RESEARCH, TOURISTS_2025, type PitchLang } from "@/content/pitch";

/* eslint-disable @next/next/no-img-element */

type Props = { photos: string[]; videos: string[]; qr: string; site: string };
const COUNT = 11;
const DARK = new Set([1, 7]);
const isVideo = (src: string) => /\.(mp4|webm|mov|m4v)$/i.test(src);

export function Deck({ photos, videos, qr, site }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const [lang, setLang] = useState<PitchLang>("uz");
  const t = COPY[lang];

  const go = useCallback((i: number) => {
    const slides = root.current?.querySelectorAll<HTMLElement>(".pz-slide");
    slides?.[Math.max(0, Math.min(COUNT - 1, i))]?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  // The slide crossing the middle of the screen is the current one.
  const pos = useRef(0);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const slides = [...el.querySelectorAll<HTMLElement>(".pz-slide")];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const slide = e.target as HTMLElement;
          slide.dataset.seen = "1";
          pos.current = slides.indexOf(slide);
          setCur(pos.current);
        }
      },
      { root: el, rootMargin: "-49% 0px -49% 0px" },
    );
    slides.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  // Keyboard and presenter remotes (remotes send PageUp / PageDown).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const move = (i: number) => {
        e.preventDefault();
        go(i);
      };
      if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) move(pos.current + 1);
      else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) move(pos.current - 1);
      else if (e.key === "Home") move(0);
      else if (e.key === "End") move(COUNT - 1);
      else if (e.code === "KeyL") setLang((l) => (l === "uz" ? "en" : "uz"));
      else if (e.code === "KeyF") {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen?.().catch(() => {});
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  // Browsers pause off-screen muted videos: start them again whenever the slide changes.
  useEffect(() => {
    root.current?.querySelectorAll<HTMLVideoElement>(".pz-vid video").forEach((v) => {
      v.muted = true;
      v.play().catch(() => {});
    });
  }, [cur]);

  return (
    <div ref={root} className="pz" data-dark={DARK.has(cur) || undefined} lang={lang}>
      <header className="pz-bar">
        <button onClick={() => go(0)} className="pz-brand" aria-label="PriceCheck">
          <LogoMark size={32} />
          <span>PriceCheck</span>
        </button>
        <nav className="pz-dots" aria-label="Slides">
          {Array.from({ length: COUNT }, (_, i) => (
            <button key={i} onClick={() => go(i)} aria-label={`${i + 1}`} aria-current={i === cur || undefined} />
          ))}
        </nav>
        <button className="pz-lang" onClick={() => setLang(lang === "uz" ? "en" : "uz")}>
          {lang === "uz" ? "EN" : "UZ"}
        </button>
      </header>

      {/* 1. Intro */}
      <section className="pz-slide pz-intro" data-seen="1">
        <div className="pz-stage pz-split">
          <div className="pz-text">
            <h1 className="pz-h1">
              {t.intro.a} <em>{t.intro.b}</em>
            </h1>
            <p className="pz-lead">{t.intro.sub}</p>
          </div>
          <div className="pz-duo">
            <Phone shot="home" className="back" />
            <Phone shot="result" className="front" />
          </div>
        </div>
      </section>

      {/* 2. Problem */}
      <section className="pz-slide pz-problem">
        <div className="pz-stage pz-split">
          <div className="pz-text">
            <h2 className="pz-h1">{t.problem.title}</h2>
            <ul className="pz-points">
              {t.problem.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <div className="pz-fact">
              <strong>{TOURISTS_2025[lang]}</strong>
              <span>
                {t.problem.stat}
                <small>{t.problem.src}</small>
              </span>
            </div>
          </div>
          <div className="pz-item">
            <img src="/pitch/doppi.webp" alt="" />
            <small>Foto: MarjonaKhidirova, CC BY-SA 4.0</small>
            <div className="pz-tag">
              <span>{t.problem.tag}</span>
              <b>?</b>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Solution */}
      <section className="pz-slide">
        <div className="pz-stage pz-solution">
          <h2 className="pz-h2">{t.solution.title}</h2>
          <div className="pz-trio">
            {(["ready", "analyzing", "result"] as const).map((s, i) => (
              <figure key={s}>
                <Phone shot={s} />
                <figcaption>{t.solution.steps[i]}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 4. How it works */}
      <section className="pz-slide pz-tech">
        <div className="pz-stage pz-solution">
          <h2 className="pz-h2">{t.tech.title}</h2>
          <div>
            <ol className="pz-flow">
              {t.tech.steps.map(([a, b], i) => {
                const Icon = [ScanSearch, Database, GitCompareArrows, Tag][i];
                return (
                  <li key={a}>
                    <Icon aria-hidden />
                    <b>{a}</b>
                    <span>{b}</span>
                  </li>
                );
              })}
            </ol>
            <div className="pz-stack">
              {["Next.js", "Postgres + pgvector", "OpenAI Vision", "Vercel Blob", "Stripe"].map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
            <p className="pz-scale">{t.tech.scale}</p>
          </div>
        </div>
      </section>

      {/* 5. Data collection */}
      <section className="pz-slide pz-data">
        <div className="pz-stage pz-split">
          <div className="pz-text">
            <h2 className="pz-h2">{t.data.title}</h2>
            <ol className="pz-steps">
              {t.data.steps.map(([a, b]) => (
                <li key={a}>
                  <b>{a}</b>
                  <span>{b}</span>
                </li>
              ))}
            </ol>
            <p className="pz-line">{t.data.line}</p>
          </div>
          {photos.length ? (
            <div className="pz-collage" data-n={Math.min(photos.length, 6)}>
              {photos.slice(0, 6).map((src) => (
                <img key={src} src={src} alt="" />
              ))}
            </div>
          ) : (
            <div className="pz-duo">
              <Phone shot="contribute" className="back" />
              <Phone shot="contribute-ai" className="front" />
            </div>
          )}
        </div>
      </section>

      {/* 6. Market and competitors */}
      <section className="pz-slide pz-market">
        <div className="pz-stage pz-solution">
          <h2 className="pz-h2">{t.market.title}</h2>
          <div>
            <div className="pz-size">
              <div>
                <strong>{TOURISTS_2025[lang]}</strong>
                <p>{t.market.tam}</p>
                <small>{t.problem.src}</small>
              </div>
              <div>
                <strong>{t.market.somValue}</strong>
                <p>{t.market.som}</p>
                <small>{t.market.somNote}</small>
              </div>
              <ul>
                {t.market.segments.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <table className="pz-compare">
              <thead>
                <tr>
                  <th />
                  {t.market.cols.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.market.rows.map(([name, ...cells], r) => (
                  <tr key={name} data-us={r === t.market.rows.length - 1 || undefined}>
                    <th>{name}</th>
                    {cells.map((c, i) => (
                      <td key={i} data-v={c}>
                        {c === "y" ? <Check aria-label="+" /> : c === "n" ? <X aria-label="-" /> : <Minus aria-label="~" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 7. Market research */}
      <section className="pz-slide pz-research">
        <div className={`pz-stage ${videos.length ? "pz-split" : "pz-wide"}`}>
          <div className="pz-text">
            <h2 className="pz-h2">{t.research.title}</h2>
            <div className="pz-nums">
              {(
                [
                  [RESEARCH.want, t.research.want],
                  [RESEARCH.wouldPay, t.research.pay],
                  [RESEARCH.bought, t.research.bought],
                ] as const
              ).map(([n, label], i) =>
                n === null ? (
                  <p key={label} className="pz-ask">
                    {t.research.ask[i]}
                  </p>
                ) : (
                  <div key={label} className="pz-num">
                    <strong>{n}</strong>
                    <div>
                      <p>{label}</p>
                      <div className="pz-people" aria-hidden>
                        {Array.from({ length: RESEARCH.interviewed }, (_, k) => (
                          <i key={k} data-on={k < n || undefined} />
                        ))}
                      </div>
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
          {videos.length > 0 && (
            <div className="pz-videos" data-n={Math.min(videos.length, 7)}>
              {videos.slice(0, 7).map((src) => (
                <div key={src} className="pz-vid" data-photo={!isVideo(src) || undefined}>
                  {isVideo(src) ? (
                    <video src={src} autoPlay muted loop playsInline disablePictureInPicture disableRemotePlayback preload="auto" tabIndex={-1} aria-hidden />
                  ) : (
                    <img src={src} alt="" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 8. Business model */}
      <section className="pz-slide">
        <div className="pz-stage pz-split pz-biz">
          <div className="pz-text">
            <h2 className="pz-h2">{t.business.title}</h2>
            <div className="pz-plans">
              {[0, PLANS["24h"].usd, PLANS["7d"].usd, PLANS.premium.usd].map((usd, i) => (
                <div key={usd} className="pz-plan" data-main={i === 2 || undefined}>
                  <p>{t.business.plans[i][0]}</p>
                  <strong>${usd}</strong>
                  <span>{t.business.plans[i][1]}</span>
                  {i === 2 && <em>{t.business.popular}</em>}
                </div>
              ))}
            </div>
            <div className="pz-channels">
              <div>
                <CreditCard />
                <p>
                  <b>{t.business.online[0]}</b>
                  {t.business.online[1]}
                </p>
              </div>
              <div>
                <QrCode />
                <p>
                  <b>{t.business.onsite[0]}</b>
                  {t.business.onsite[1]}
                </p>
              </div>
            </div>
          </div>
          <Phone shot="paywall" bar="#7b7a78" />
        </div>
      </section>

      {/* 9. Team */}
      <section className="pz-slide pz-team">
        <div className="pz-stage pz-solution">
          <h2 className="pz-h2">{t.team.title}</h2>
          <div className="pz-cards">
            {t.team.people.map((p) => (
              <article key={p.name}>
                <img src={`/pitch/team/${p.photo}.webp?v=4`} alt={p.name} />
                <div>
                  <h3>{p.name}</h3>
                  <p className="pz-role">{p.role}</p>
                  <ul>
                    {p.facts.map(([what, note]) => (
                      <li key={what}>
                        {what} {note && <span>{note}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Status, plans and ask */}
      <section className="pz-slide pz-road">
        <div className="pz-stage pz-solution">
          <h2 className="pz-h2">{t.road.title}</h2>
          <div>
            <div className="pz-phases">
              {t.road.phases.map(([when, ...items], i) => (
                <article key={when} data-now={i === 0 || undefined}>
                  <p>{when}</p>
                  <ul>
                    {items.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <div className="pz-ask-box">
              <div>
                <p>{t.road.askLabel}</p>
                <strong>$10 000</strong>
                <small>{t.road.askNote}</small>
              </div>
              <ul>
                {t.road.uses.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 11. Closing */}
      <section className="pz-slide pz-close">
        <div className="pz-stage pz-split">
          <div className="pz-text">
            <h2 className="pz-h1">{t.close.title}</h2>
            <p className="pz-lead">{t.close.sub}</p>
            <ul className="pz-contacts">
              <li>
                <Send /> {CONTACT.telegramHandle}
              </li>
              <li>
                <PhoneIcon /> {CONTACT.phoneDisplay}
              </li>
              <li>
                <Mail /> {CONTACT.email}
              </li>
            </ul>
          </div>
          <div className="pz-qr">
            <div dangerouslySetInnerHTML={{ __html: qr }} />
            <p>
              <Camera /> {site}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

/** iPhone frame around a real 390x844 screenshot; everything scales from one width. */
function Phone({ shot, className = "", bar }: { shot: string; className?: string; bar?: string }) {
  return (
    <div className={`pz-phone ${className}`}>
      <div className="pz-screen" style={bar ? { background: bar, color: "#fff" } : undefined}>
        <div className="pz-status">
          <span>9:41</span>
          <i />
          <svg viewBox="0 0 54 14" fill="currentColor" aria-hidden>
            <rect x="0" y="8" width="3" height="5" rx="1" />
            <rect x="4.7" y="5.6" width="3" height="7.4" rx="1" />
            <rect x="9.4" y="3" width="3" height="10" rx="1" />
            <rect x="14.1" y="0.5" width="3" height="12.5" rx="1" />
            <rect x="26.5" y="1" width="23" height="11.5" rx="3.6" fill="none" stroke="currentColor" opacity=".45" />
            <rect x="28.3" y="2.8" width="19.4" height="7.9" rx="2" />
            <rect x="50.7" y="4.8" width="1.6" height="4" rx=".8" opacity=".5" />
          </svg>
        </div>
        <img src={`/pitch/shots/${shot}.webp`} alt="" />
      </div>
    </div>
  );
}
