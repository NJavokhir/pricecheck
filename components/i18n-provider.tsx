"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { DICTS, LANGS, LANG_LABELS, type Dict, type Lang } from "@/lib/i18n";
import type { Currency } from "@/lib/categories";

type Ctx = {
  lang: Lang;
  t: Dict;
  setLang: (l: Lang) => void;
  currency: Currency;
  setCurrency: (c: Currency) => void;
};

const I18nContext = createContext<Ctx | null>(null);

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function I18nProvider({
  initialLang,
  initialCurrency,
  children,
}: {
  initialLang: Lang;
  initialCurrency: Currency;
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [currency, setCurrencyState] = useState<Currency>(initialCurrency);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    setCookie("lang", l);
    document.documentElement.lang = l;
  }, []);
  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c);
    setCookie("currency", c);
  }, []);
  return (
    <I18nContext.Provider value={{ lang, t: DICTS[lang], setLang, currency, setCurrency }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n outside provider");
  return ctx;
}

export function LangSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <div className="flex h-9 items-center rounded-full border border-[var(--line-strong)] bg-[var(--card)] p-0.5 text-xs font-semibold">
      {LANGS.map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`h-full rounded-full px-2 transition sm:px-2.5 ${
            l === lang ? "bg-[var(--fg)] text-[var(--bg)]" : "text-[var(--muted)] hover:text-[var(--fg)]"
          }`}
          aria-pressed={l === lang}
        >
          {LANG_LABELS[l]}
        </button>
      ))}
    </div>
  );
}
