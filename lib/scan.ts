import { sql, toVector } from "./db";
import { composeSearchText, describeImages, embed, rerank, type Description, type RerankResult } from "./ai";
import { estimatePrice, MIN_SCORE, type PriceEstimate } from "./pricing";

export type MatchView = {
  id: number;
  title: string;
  category: string;
  imageUrl: string | null;
  sizeCm: number | null;
  score: number;
  relation: RerankResult["relation"];
  prices: {
    price_uzs: number;
    price: number;
    currency: string;
    price_type: string;
    seller_name: string | null;
    market: string | null;
    city: string | null;
    observed_at: string;
  }[];
};

export type ScanResult = {
  description: Description;
  price: PriceEstimate;
  matches: MatchView[];
};

const CANDIDATES = 12;
const RERANK_TOP = 8;

export async function runScan(imageForAi: string): Promise<ScanResult> {
  const description = await describeImages([imageForAi]);
  // Always estimate, even for non-souvenir items: dataset match if any, otherwise the AI price estimate.

  const searchText = composeSearchText({ ...description, size_cm: description.size_estimate_cm });
  const vector = await embed(searchText);

  const candidates = await sql`
    SELECT i.id, i.title, i.category, i.size_cm,
           (SELECT url FROM item_images im WHERE im.item_id = i.id ORDER BY im.is_primary DESC, im.id LIMIT 1) AS image_url,
           1 - (i.embedding <=> ${toVector(vector)}::vector) AS sim
    FROM items i
    WHERE i.status = 'approved' AND i.embedding IS NOT NULL
    ORDER BY i.embedding <=> ${toVector(vector)}::vector
    LIMIT ${CANDIDATES}`;

  let scored: { id: number; score: number; relation: RerankResult["relation"] }[] = [];
  if (candidates.length) {
    const top = candidates.slice(0, RERANK_TOP);
    try {
      const rr = await rerank(
        imageForAi,
        top.map((c) => ({ id: c.id, title: c.title, imageUrl: c.image_url, sizeCm: c.size_cm })),
      );
      const byId = new Map(rr.map((r) => [r.id, r]));
      scored = top.map((c) => {
        const r = byId.get(c.id);
        return { id: c.id, score: r ? r.score : 0, relation: r ? r.relation : "different" };
      });
    } catch (e) {
      console.error("rerank failed, falling back to embedding similarity", e);
      scored = top.map((c) => ({
        id: c.id,
        score: Math.max(0, Math.min(1, (Number(c.sim) - 0.45) * 2)),
        relation: "similar" as const,
      }));
    }
  }

  const relevant = scored.filter((s) => s.score >= MIN_SCORE).sort((a, b) => b.score - a.score);
  const ids = relevant.map((r) => r.id);
  const obs = ids.length
    ? await sql`
        SELECT item_id, price, currency, price_uzs, price_type, seller_name, market, city, observed_at
        FROM price_observations WHERE item_id = ANY(${ids}) ORDER BY observed_at DESC`
    : [];

  const candById = new Map(candidates.map((c) => [c.id, c]));
  const matches: MatchView[] = relevant.map((r) => {
    const c = candById.get(r.id)!;
    return {
      id: r.id,
      title: c.title,
      category: c.category,
      imageUrl: c.image_url,
      sizeCm: c.size_cm,
      score: r.score,
      relation: r.relation,
      prices: obs
        .filter((o) => o.item_id === r.id)
        .map((o) => ({
          price_uzs: Number(o.price_uzs),
          price: Number(o.price),
          currency: o.currency,
          price_type: o.price_type,
          seller_name: o.seller_name,
          market: o.market,
          city: o.city,
          observed_at: new Date(o.observed_at).toISOString().slice(0, 10),
        })),
    };
  });

  const price = estimatePrice(
    matches.map((m) => ({ itemId: m.id, score: m.score, sizeCm: m.sizeCm, observations: m.prices })),
    description.size_estimate_cm,
    { low: description.fallback_price_uzs_low, high: description.fallback_price_uzs_high },
  );

  return { description, price, matches };
}
