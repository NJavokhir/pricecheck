export type Observation = {
  price_uzs: number;
  price_type: string;
  observed_at: string | Date;
};

export type ScoredMatch = {
  itemId: number;
  score: number;
  sizeCm: number | null;
  observations: Observation[];
};

export type PriceEstimate = {
  low: number;
  mid: number;
  high: number;
  confidence: "high" | "medium" | "low";
  basis: "dataset" | "ai_estimate";
  sampleSize: number;
  itemCount: number;
  latestDate: string | null;
};

export const MIN_SCORE = 0.55;
const STRONG_SCORE = 0.75;

const TYPE_WEIGHT: Record<string, number> = { sold: 1, negotiated: 1, asking: 0.6, online: 0.5 };

function freshness(date: string | Date): number {
  const days = (Date.now() - new Date(date).getTime()) / 86_400_000;
  if (days <= 90) return 1;
  if (days <= 180) return 0.8;
  if (days <= 365) return 0.5;
  return 0.3;
}

function sizeFactor(query: number | null, item: number | null): number {
  if (!query || !item) return 1;
  const r = Math.min(2, Math.max(0.5, query / item));
  return Math.pow(r, 0.8);
}

export function weightedQuantile(points: { v: number; w: number }[], q: number): number {
  const sorted = [...points].sort((a, b) => a.v - b.v);
  const total = sorted.reduce((s, p) => s + p.w, 0);
  let acc = 0;
  for (const p of sorted) {
    acc += p.w;
    if (acc / total >= q) return p.v;
  }
  return sorted[sorted.length - 1].v;
}

export function roundPrice(uzs: number): number {
  const step = uzs >= 500_000 ? 10_000 : uzs >= 100_000 ? 5_000 : 1_000;
  return Math.max(step, Math.round(uzs / step) * step);
}

export function estimatePrice(
  matches: ScoredMatch[],
  querySizeCm: number | null,
  fallback: { low: number; high: number },
): PriceEstimate {
  const usable = matches.filter((m) => m.score >= MIN_SCORE && m.observations.length > 0);
  const points: { v: number; w: number }[] = [];
  let latest: number | null = null;

  for (const m of usable) {
    const sf = sizeFactor(querySizeCm, m.sizeCm);
    for (const o of m.observations) {
      const w = m.score * m.score * (TYPE_WEIGHT[o.price_type] ?? 0.6) * freshness(o.observed_at);
      points.push({ v: Number(o.price_uzs) * sf, w });
      const t = new Date(o.observed_at).getTime();
      if (latest === null || t > latest) latest = t;
    }
  }

  if (points.length === 0) {
    const low = roundPrice(Math.max(1000, fallback.low));
    const high = roundPrice(Math.max(fallback.high, fallback.low * 1.2));
    return {
      low,
      high,
      mid: roundPrice((low + high) / 2),
      confidence: "low",
      basis: "ai_estimate",
      sampleSize: 0,
      itemCount: 0,
      latestDate: null,
    };
  }

  let low = weightedQuantile(points, 0.25);
  const mid = weightedQuantile(points, 0.5);
  let high = weightedQuantile(points, 0.75);
  if (high - low < mid * 0.15) {
    low = Math.min(low, mid * 0.88);
    high = Math.max(high, mid * 1.12);
  }

  const strong = usable.filter((m) => m.score >= STRONG_SCORE).length;
  const confidence: PriceEstimate["confidence"] =
    strong >= 3 && points.length >= 3 ? "high" : strong >= 1 || usable.length >= 2 ? "medium" : "low";

  return {
    low: roundPrice(low),
    mid: roundPrice(mid),
    high: roundPrice(high),
    confidence,
    basis: "dataset",
    sampleSize: points.length,
    itemCount: usable.length,
    latestDate: latest ? new Date(latest).toISOString().slice(0, 10) : null,
  };
}

export type Verdict = "great" | "fair" | "high" | "overpriced";

export function judgeSellerPrice(sellerUzs: number, est: Pick<PriceEstimate, "low" | "high">): Verdict {
  if (sellerUzs <= est.low) return "great";
  if (sellerUzs <= est.high * 1.05) return "fair";
  if (sellerUzs <= est.high * 1.4) return "high";
  return "overpriced";
}

export function negotiation(est: Pick<PriceEstimate, "low" | "mid" | "high">) {
  return {
    openWith: roundPrice(est.low * 0.85),
    target: est.mid,
    walkAway: est.high,
  };
}
