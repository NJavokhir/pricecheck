import type { Currency } from "./categories";

/** UZS per 1 unit of currency. */
export type Rates = Record<Currency, number>;

const FALLBACK: Rates = { UZS: 1, USD: 12600, EUR: 14600, RUB: 160 };

let cache: { at: number; rates: Rates } | null = null;

export async function getRates(): Promise<Rates> {
  if (cache && Date.now() - cache.at < 6 * 3600_000) return cache.rates;
  try {
    const res = await fetch("https://cbu.uz/uz/arkhiv-kursov-valyut/json/", {
      signal: AbortSignal.timeout(4000),
      next: { revalidate: 21600 },
    } as RequestInit);
    const data = (await res.json()) as { Ccy: string; Rate: string; Nominal?: string }[];
    const get = (c: string) => {
      const r = data.find((d) => d.Ccy === c);
      return r ? Number(r.Rate) / Number(r.Nominal || 1) : undefined;
    };
    const rates: Rates = {
      UZS: 1,
      USD: get("USD") ?? FALLBACK.USD,
      EUR: get("EUR") ?? FALLBACK.EUR,
      RUB: get("RUB") ?? FALLBACK.RUB,
    };
    cache = { at: Date.now(), rates };
    return rates;
  } catch {
    return FALLBACK;
  }
}

export function toUzs(amount: number, currency: Currency, rates: Rates): number {
  return amount * (rates[currency] ?? 1);
}
