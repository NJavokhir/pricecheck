import { test } from "node:test";
import assert from "node:assert/strict";
import {
  estimatePrice,
  judgeSellerPrice,
  MIN_SCORE,
  negotiation,
  roundPrice,
  weightedQuantile,
  type ScoredMatch,
} from "./pricing";
import { toUzs } from "./currency";

const today = new Date().toISOString();
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
const sold = (price_uzs: number, observed_at = today) => ({ price_uzs, price_type: "sold", observed_at });
const match = (score: number, prices: number[], sizeCm: number | null = null, id = 1): ScoredMatch => ({
  itemId: id,
  score,
  sizeCm,
  observations: prices.map((p) => sold(p)),
});
const FALLBACK = { low: 50_000, high: 90_000 };

test("roundPrice uses a step that grows with the price", () => {
  assert.equal(roundPrice(12_400), 12_000);
  assert.equal(roundPrice(123_000), 125_000);
  assert.equal(roundPrice(1_234_000), 1_230_000);
  assert.equal(roundPrice(200), 1_000, "never rounds down to zero");
});

test("weightedQuantile follows the weights, not the count", () => {
  const pts = [
    { v: 10, w: 1 },
    { v: 20, w: 1 },
    { v: 30, w: 8 },
  ];
  assert.equal(weightedQuantile(pts, 0.5), 30);
  assert.equal(weightedQuantile(pts, 0.1), 10);
  assert.equal(weightedQuantile([{ v: 5, w: 1 }], 0.75), 5);
});

test("no usable match falls back to the AI estimate with low confidence", () => {
  const est = estimatePrice([match(MIN_SCORE - 0.01, [100_000])], null, FALLBACK);
  assert.equal(est.basis, "ai_estimate");
  assert.equal(est.confidence, "low");
  assert.equal(est.sampleSize, 0);
  assert.deepEqual([est.low, est.mid, est.high], [50_000, 70_000, 90_000]);
});

test("matches without observations are ignored", () => {
  const est = estimatePrice([{ itemId: 1, score: 0.95, sizeCm: null, observations: [] }], null, FALLBACK);
  assert.equal(est.basis, "ai_estimate");
});

test("dataset estimate gives an ordered range around the real prices", () => {
  const prices = [80_000, 90_000, 100_000, 110_000, 120_000];
  const est = estimatePrice([match(0.9, prices, null, 1), match(0.85, prices, null, 2), match(0.8, prices, null, 3)], null, FALLBACK);
  assert.equal(est.basis, "dataset");
  assert.equal(est.confidence, "high");
  assert.equal(est.itemCount, 3);
  assert.equal(est.sampleSize, 15);
  assert.ok(est.low <= est.mid && est.mid <= est.high);
  assert.ok(est.low >= 80_000 && est.high <= 120_000);
  assert.equal(est.latestDate, today.slice(0, 10));
});

test("a single identical price still produces a usable range (about ±12%, then rounded)", () => {
  const est = estimatePrice([match(0.9, [100_000])], null, FALLBACK);
  assert.equal(est.mid, 100_000);
  assert.deepEqual([est.low, est.high], [88_000, 110_000]);
});

test("confidence drops with weaker matches", () => {
  assert.equal(estimatePrice([match(0.8, [100_000])], null, FALLBACK).confidence, "medium");
  assert.equal(estimatePrice([match(0.6, [100_000])], null, FALLBACK).confidence, "low");
  assert.equal(estimatePrice([match(0.6, [100_000], null, 1), match(0.6, [100_000], null, 2)], null, FALLBACK).confidence, "medium");
});

test("a larger item than the reference costs more, capped at 2x size", () => {
  const ref = estimatePrice([match(0.9, [100_000], 20)], 20, FALLBACK).mid;
  const big = estimatePrice([match(0.9, [100_000], 20)], 40, FALLBACK).mid;
  const huge = estimatePrice([match(0.9, [100_000], 20)], 400, FALLBACK).mid;
  assert.ok(big > ref);
  assert.equal(huge, big, "size ratio is clamped");
});

test("closer matches and fresh, sold prices weigh more", () => {
  const close = match(0.95, [200_000], null, 1);
  const far = match(0.56, [100_000, 100_000], null, 2);
  assert.equal(estimatePrice([close, far], null, FALLBACK).mid, 200_000);

  const fresh = { itemId: 1, score: 0.9, sizeCm: null, observations: [sold(200_000)] };
  const stale = { itemId: 2, score: 0.9, sizeCm: null, observations: [sold(100_000, daysAgo(500))] };
  assert.equal(estimatePrice([fresh, stale], null, FALLBACK).mid, 200_000);

  const asking = {
    itemId: 3,
    score: 0.9,
    sizeCm: null,
    observations: [{ price_uzs: 300_000, price_type: "online", observed_at: today }],
  };
  assert.equal(estimatePrice([fresh, asking], null, FALLBACK).mid, 200_000);
});

test("seller price verdicts", () => {
  const est = { low: 80_000, high: 120_000 };
  assert.equal(judgeSellerPrice(75_000, est), "great");
  assert.equal(judgeSellerPrice(125_000, est), "fair");
  assert.equal(judgeSellerPrice(160_000, est), "high");
  assert.equal(judgeSellerPrice(200_000, est), "overpriced");
});

test("negotiation opens below the range and walks away at the top", () => {
  const n = negotiation({ low: 80_000, mid: 100_000, high: 120_000 });
  assert.deepEqual(n, { openWith: 68_000, target: 100_000, walkAway: 120_000 });
});

test("currency conversion to UZS", () => {
  const rates = { UZS: 1, USD: 12_600, EUR: 14_600, RUB: 160 };
  assert.equal(toUzs(10, "USD", rates), 126_000);
  assert.equal(toUzs(5_000, "UZS", rates), 5_000);
});
