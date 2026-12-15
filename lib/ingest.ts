import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { sql, toVector } from "./db";
import { composeSearchText, describeImages, embed, type Description } from "./ai";
import { getRates, toUzs } from "./currency";
import type { Currency } from "./categories";

export async function uploadImage(buf: Buffer, contentType: string, folder: "items" | "scans", name?: string) {
  const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
  const blob = await put(`${folder}/${name ?? randomUUID()}.${ext}`, buf, {
    access: "public",
    contentType,
    addRandomSuffix: !name,
    allowOverwrite: !!name,
  });
  return blob.url;
}

export type NewItemInput = {
  imageUrls: string[];
  title?: string | null;
  category?: string | null;
  material?: string | null;
  sizeCm?: number | null;
  originStyle?: string | null;
  notes?: string | null;
  description?: Description | null;
  price: number;
  currency: Currency;
  priceType: string;
  sellerName?: string | null;
  market?: string | null;
  city?: string | null;
  observedAt?: string | null;
  userId?: number | null;
  source?: string;
  externalId?: string | null;
};

export async function createItem(input: NewItemInput) {
  if (!input.imageUrls.length) throw new Error("At least one image is required");
  const hint = [input.title, input.notes].filter(Boolean).join(". ") || undefined;
  const d = input.description ?? (await describeImages(input.imageUrls, hint));

  const merged = {
    title: input.title?.trim() || d.title,
    category: input.category || d.category,
    subcategory: d.subcategory,
    material: input.material?.trim() || d.material,
    technique: d.technique,
    origin_style: input.originStyle?.trim() || d.origin_style,
    colors: d.colors,
    pattern: d.pattern,
    size_cm: input.sizeCm ?? d.size_estimate_cm,
    search_text: d.search_text,
  };
  const searchText = composeSearchText(merged);
  const [vector, rates] = await Promise.all([embed(searchText), getRates()]);

  const rows = await sql`
    INSERT INTO items (title, category, subcategory, material, technique, origin_style, size_cm, colors,
                       attributes, notes, search_text, embedding, status, source, external_id, created_by)
    VALUES (${merged.title}, ${merged.category}, ${merged.subcategory}, ${merged.material}, ${merged.technique},
            ${merged.origin_style}, ${merged.size_cm}, ${merged.colors},
            ${JSON.stringify({ pattern: d.pattern, quality_tier: d.quality_tier, ai: d })}, ${input.notes ?? null},
            ${searchText}, ${toVector(vector)}::vector, 'approved', ${input.source ?? "field"},
            ${input.externalId ?? null}, ${input.userId ?? null})
    RETURNING id`;
  const itemId = rows[0].id as number;

  for (let i = 0; i < input.imageUrls.length; i++) {
    await sql`INSERT INTO item_images (item_id, url, is_primary) VALUES (${itemId}, ${input.imageUrls[i]}, ${i === 0})`;
  }
  await addObservation(itemId, input, rates);
  return { id: itemId, title: merged.title, category: merged.category };
}

export async function addObservation(
  itemId: number,
  o: Pick<NewItemInput, "price" | "currency" | "priceType" | "sellerName" | "market" | "city" | "observedAt" | "userId" | "source">,
  rates?: Awaited<ReturnType<typeof getRates>>,
) {
  const r = rates ?? (await getRates());
  const priceUzs = Math.round(toUzs(o.price, o.currency, r));
  await sql`
    INSERT INTO price_observations (item_id, price, currency, price_uzs, price_type, seller_name, market, city, observed_at, source, created_by)
    VALUES (${itemId}, ${o.price}, ${o.currency}, ${priceUzs}, ${o.priceType}, ${o.sellerName ?? null}, ${o.market ?? null},
            ${o.city ?? null}, ${o.observedAt || new Date().toISOString().slice(0, 10)}, ${o.source ?? "field"}, ${o.userId ?? null})`;
}
