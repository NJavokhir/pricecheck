"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { ChevronDown } from "lucide-react";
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
    <>
      {/* Phones: one compact pill, like the currency picker */}
      <label className="relative inline-flex h-9 items-center gap-1 rounded-full border border-[var(--line-strong)] bg-[var(--card)] pl-2.5 pr-2 text-xs font-semibold text-[var(--fg)] focus-within:border-[var(--brand)] sm:hidden">
        <span aria-hidden>{LANG_LABELS[lang]}</span>
        <ChevronDown className="h-3.5 w-3.5 text-[var(--muted)]" />
        <select
          aria-label="Language"
          value={lang}
          onChange={(e) => setLang(e.target.value as Lang)}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0"
        >
          {LANGS.map((l) => (
            <option key={l} value={l}>
              {LANG_NAMES[l]}
            </option>
          ))}
        </select>
      </label>
      <div className="hidden h-9 items-center rounded-full border border-[var(--line-strong)] bg-[var(--card)] p-0.5 text-xs font-semibold sm:flex">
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
    </>
  );
}

const LANG_NAMES: Record<Lang, string> = { en: "English", ru: "Русский", uz: "O'zbekcha" };
