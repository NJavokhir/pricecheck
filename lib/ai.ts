import OpenAI from "openai";
import { CATEGORIES, type Category } from "./categories";

let _client: OpenAI | null = null;
function client() {
  // Strip a stray BOM/whitespace that some shells add when piping env values.
  if (!_client) _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY?.replace(/^﻿/, "").trim() });
  return _client;
}

const MODEL = () => process.env.OPENAI_MODEL || "gpt-5.4-mini";
const EMBED_MODEL = "text-embedding-3-small";

function reasoningOpts(): { reasoning?: { effort: "low" | "minimal" | "medium" | "none" } } {
  const e = process.env.OPENAI_REASONING_EFFORT ?? "low";
  if (!e || e === "off") return {};
  return { reasoning: { effort: e as "low" } };
}

export type Description = {
  is_souvenir: boolean;
  title: string;
  category: Category;
  subcategory: string;
  material: string;
  technique: string;
  origin_style: string;
  colors: string[];
  pattern: string;
  size_estimate_cm: number | null;
  quality_tier: "mass_produced" | "standard" | "handmade_fine";
  search_text: string;
  fallback_price_uzs_low: number;
  fallback_price_uzs_high: number;
};

const DESCRIPTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "is_souvenir",
    "title",
    "category",
    "subcategory",
    "material",
    "technique",
    "origin_style",
    "colors",
    "pattern",
    "size_estimate_cm",
    "quality_tier",
    "search_text",
    "fallback_price_uzs_low",
    "fallback_price_uzs_high",
  ],
  properties: {
    is_souvenir: {
      type: "boolean",
      description: "true if the main object is a souvenir, handicraft or gift item a tourist could buy",
    },
    title: { type: "string", description: "Short English product name, e.g. 'Rishtan ceramic plate with pomegranate motif'" },
    category: { type: "string", enum: [...CATEGORIES] },
    subcategory: { type: "string", description: "e.g. plate, bowl, teapot, suzani, scarf, skullcap, magnet" },
    material: { type: "string" },
    technique: { type: "string", description: "e.g. hand-painted glaze, machine embroidery, hand embroidery, carved" },
    origin_style: { type: "string", description: "Regional style if recognizable: Rishtan, Gijduvan, Bukhara, Khiva, Margilan, Chust, unknown" },
    colors: { type: "array", items: { type: "string" } },
    pattern: { type: "string", description: "Main motifs and ornaments" },
    size_estimate_cm: {
      type: ["number", "null"],
      description: "Largest dimension in cm if it can be estimated, else null",
    },
    quality_tier: { type: "string", enum: ["mass_produced", "standard", "handmade_fine"] },
    search_text: {
      type: "string",
      description:
        "Dense English description (30-60 words) of visually distinguishing features for similarity search: object type, shape, material, colors, motifs, technique, size class, regional style, craftsmanship.",
    },
    fallback_price_uzs_low: {
      type: "number",
      description:
        "Lower bound of a fair price in UZS for this exact item in Uzbekistan today: at a Samarkand/Bukhara souvenir market if it is a souvenir/handicraft, otherwise a typical local shop/bazaar retail price. Never 0.",
    },
    fallback_price_uzs_high: { type: "number", description: "Upper bound of that fair price in UZS" },
  },
} as const;

const DESCRIBE_INSTRUCTIONS = `You are an expert appraiser of Uzbek and Central Asian souvenirs and handicrafts
(Rishtan and Gijduvan ceramics, suzani embroidery, ikat silk and cotton (atlas, adras), doppi skullcaps,
Chust knives, carved wood (lauh stands, boxes), copper chasing, jewelry, miniature paintings, magnets and small souvenirs).
Look at the photo(s) of ONE product and describe the main item precisely. Be concrete about what is visible;
do not invent brand names. Distinguish handmade from mass-produced (printed patterns, perfect repetition, plastic) carefully.
If the photo shows something that is not a souvenir (any other product), still identify it as precisely as possible,
use category "other" when nothing fits, and give a realistic local price for it.
Prices must be realistic for Uzbekistan (tourist souvenir markets for handicrafts), in Uzbek som (UZS).`;

function parseJson<T>(text: string): T {
  return JSON.parse(text) as T;
}

export async function describeImages(imageUrls: string[], hint?: string): Promise<Description> {
  const content: OpenAI.Responses.ResponseInputContent[] = [
    {
      type: "input_text",
      text: hint ? `Additional context from the person who took the photo: ${hint}` : "Describe this product.",
    },
    ...imageUrls.slice(0, 3).map(
      (url) => ({ type: "input_image", image_url: url, detail: "auto" }) as OpenAI.Responses.ResponseInputImage,
    ),
  ];
  const res = await client().responses.create({
    model: MODEL(),
    instructions: DESCRIBE_INSTRUCTIONS,
    input: [{ role: "user", content }],
    text: {
      format: { type: "json_schema", name: "souvenir_description", schema: DESCRIPTION_SCHEMA, strict: true },
    },
    ...reasoningOpts(),
  });
  return parseJson<Description>(res.output_text);
}

export type RerankResult = { id: number; score: number; relation: "same_product" | "very_similar" | "similar" | "different" };

const RERANK_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["matches"],
  properties: {
    matches: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "score", "relation"],
        properties: {
          id: { type: "integer" },
          score: { type: "number", description: "0..1 comparability for pricing" },
          relation: { type: "string", enum: ["same_product", "very_similar", "similar", "different"] },
        },
      },
    },
  },
} as const;

export async function rerank(
  queryImage: string,
  candidates: { id: number; title: string; imageUrl: string | null; sizeCm: number | null }[],
): Promise<RerankResult[]> {
  const content: OpenAI.Responses.ResponseInputContent[] = [
    { type: "input_text", text: "QUERY product photo:" },
    { type: "input_image", image_url: queryImage, detail: "low" },
  ];
  for (const c of candidates) {
    content.push({
      type: "input_text",
      text: `Candidate id=${c.id}: ${c.title}${c.sizeCm ? ` (${c.sizeCm} cm)` : ""}`,
    });
    if (c.imageUrl) content.push({ type: "input_image", image_url: c.imageUrl, detail: "low" });
  }
  const res = await client().responses.create({
    model: MODEL(),
    instructions: `You compare a tourist's photo of a souvenir (QUERY) with candidate products from a price database.
For EVERY candidate return a score 0..1 meaning "how well this candidate's price predicts the query's price":
same product type, same material, similar size class, same technique and craftsmanship level, similar decoration complexity.
0.9-1.0 = same product/model; 0.7-0.9 = very similar (same type & quality, small differences in color/pattern);
0.4-0.7 = similar type but notable differences (size, quality, technique); below 0.4 = different product.
The object type must match: a teapot vs a bowl vs a plate, or a scarf vs a cushion cover vs a wall suzani, are DIFFERENT
products even with the same material and painting style — score them at most 0.45 and relation "different" or "similar".
Mass-produced vs fine handmade of the same type: at most 0.6.
Return one entry per candidate id.`,
    input: [{ role: "user", content }],
    text: { format: { type: "json_schema", name: "rerank", schema: RERANK_SCHEMA, strict: true } },
    ...reasoningOpts(),
  });
  return parseJson<{ matches: RerankResult[] }>(res.output_text).matches;
}

export async function embed(text: string): Promise<number[]> {
  const res = await client().embeddings.create({ model: EMBED_MODEL, input: text });
  return res.data[0].embedding;
}

/** Same composition for dataset items and tourist queries so their embeddings are comparable. */
export function composeSearchText(d: {
  title?: string | null;
  category?: string | null;
  subcategory?: string | null;
  material?: string | null;
  technique?: string | null;
  origin_style?: string | null;
  colors?: string[] | null;
  pattern?: string | null;
  size_cm?: number | null;
  search_text?: string | null;
}): string {
  return [
    d.title,
    [d.category, d.subcategory].filter(Boolean).join(" / "),
    d.material && `Material: ${d.material}`,
    d.technique && `Technique: ${d.technique}`,
    d.origin_style && d.origin_style !== "unknown" && `Style: ${d.origin_style}`,
    d.colors?.length ? `Colors: ${d.colors.join(", ")}` : null,
    d.pattern && `Pattern: ${d.pattern}`,
    d.size_cm ? `Size: about ${Math.round(d.size_cm)} cm` : null,
    d.search_text,
  ]
    .filter(Boolean)
    .join(". ");
}
