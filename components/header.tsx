"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { LangSwitch, useI18n } from "./i18n-provider";
import { CURRENCIES, type Currency } from "@/lib/categories";

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--brand)" />
      {/* 8-point girih star */}
      <g fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round">
        <rect x="9.5" y="9.5" width="13" height="13" rx="1.5" />
        <rect x="9.5" y="9.5" width="13" height="13" rx="1.5" transform="rotate(45 16 16)" />
      </g>
      <circle cx="16" cy="16" r="2.3" fill="#fff" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2 sm:gap-2.5" aria-label="PriceCheck home">
      <LogoMark />
      <span className="text-base font-semibold tracking-tight sm:text-[17px]">
        Price<span className="text-[var(--brand)]">Check</span>
      </span>
    </Link>
  );
}

export function CurrencySelect() {
  const { currency, setCurrency } = useI18n();
  return (
    <label className="relative inline-flex h-9 items-center gap-1 rounded-full border border-[var(--line-strong)] bg-[var(--card)] pl-2.5 pr-2 text-xs font-semibold text-[var(--fg)] focus-within:border-[var(--brand)] sm:h-8 sm:pl-3">
      <span aria-hidden>{currency}</span>
      <ChevronDown className="h-3.5 w-3.5 text-[var(--muted)]" />
      {/* Transparent 16px select on top: keeps the pill compact without iOS zooming in on focus */}
      <select
        aria-label="Currency"
        value={currency}
        onChange={(e) => setCurrency(e.target.value as Currency)}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0"
      >
        {CURRENCIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Header({
  showCurrency = true,
  nav,
  width = "max-w-6xl",
}: {
  showCurrency?: boolean;
  nav?: React.ReactNode;
  width?: string;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] backdrop-blur-xl">
      <div className={`mx-auto flex h-16 ${width} items-center justify-between gap-2 px-3 min-[360px]:px-4 sm:gap-3 sm:px-6`}>
        <Logo />
        <div className="flex items-center gap-1.5 min-[360px]:gap-2 sm:gap-3">
          {nav}
          {showCurrency && <CurrencySelect />}
          <LangSwitch />
        </div>
      </div>
    </header>
  );
}
