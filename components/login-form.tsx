"use client";

import { useState } from "react";
import { ArrowRight, LoaderCircle, Lock } from "lucide-react";
import { Header, LogoMark } from "./header";
import { useI18n } from "./i18n-provider";

export function LoginForm({ next }: { next: string }) {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      window.location.href = next;
    } else {
      setError(t.loginFailed);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col">
      <Header showCurrency={false} />
      <main className="hero-glow relative flex flex-1 items-start justify-center px-4 pb-16 pt-12 sm:pt-20">
        <div className="girih pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
        <form onSubmit={submit} className="card-elev relative w-full max-w-sm p-6 sm:p-8">
          <LogoMark size={40} />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">{t.login}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--muted)]">
            <Lock className="h-3.5 w-3.5" /> PriceCheck · {t.contribute}
          </p>
          <div className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="email">
                {t.email}
              </label>
              <input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="password">
                {t.password}
              </label>
              <input
                id="password"
                className="input"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && <p className="rounded-lg bg-[var(--bad-soft)] px-3 py-2 text-sm text-[var(--bad)]">{error}</p>}
            <button className="btn btn-primary btn-lg w-full" disabled={busy}>
              {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : null}
              {t.login}
              {!busy && <ArrowRight className="h-5 w-5" />}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
