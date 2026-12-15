import { requireUser } from "@/lib/auth";
import { CURRENCIES, PRICE_TYPES, type Currency } from "@/lib/categories";
import { sql } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { createItem } from "@/lib/ingest";
import type { Description } from "@/lib/ai";

export const maxDuration = 60;

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const mine = url.searchParams.get("mine") === "1" || user.role !== "admin";
    const status = url.searchParams.get("status");
    const rows = await sql`
      SELECT i.id, i.title, i.category, i.material, i.size_cm, i.status, i.source, i.created_at,
             u.email AS created_by_email,
             (SELECT url FROM item_images im WHERE im.item_id = i.id ORDER BY im.is_primary DESC, im.id LIMIT 1) AS image_url,
             (SELECT json_agg(json_build_object('price', p.price, 'currency', p.currency, 'price_uzs', p.price_uzs,
                     'price_type', p.price_type, 'seller_name', p.seller_name, 'market', p.market, 'city', p.city,
                     'observed_at', p.observed_at) ORDER BY p.observed_at DESC)
                FROM price_observations p WHERE p.item_id = i.id) AS prices
      FROM items i LEFT JOIN users u ON u.id = i.created_by
      WHERE (${mine}::boolean = false OR i.created_by = ${user.id})
        AND (${status}::text IS NULL OR i.status = ${status})
      ORDER BY i.created_at DESC
      LIMIT 200`;
    return Response.json({ items: rows });
  } catch (err) {
    return errorResponse(err);
  }
}

type Body = {
  imageUrls: string[];
  description?: Description | null;
  title?: string;
  category?: string;
  material?: string;
  sizeCm?: number | string | null;
  originStyle?: string;
  notes?: string;
  price: number | string;
  currency: Currency;
  priceType: string;
  sellerName?: string;
  market?: string;
  city?: string;
  observedAt?: string;
};

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = (await req.json()) as Body;
    const price = Number(b.price);
    if (!Array.isArray(b.imageUrls) || !b.imageUrls.length) return Response.json({ error: "imageUrls required" }, { status: 400 });
    if (!b.imageUrls.every((u) => typeof u === "string" && u.includes(".blob.vercel-storage.com/")))
      return Response.json({ error: "invalid image url" }, { status: 400 });
    if (!price || price <= 0) return Response.json({ error: "price required" }, { status: 400 });
    if (!CURRENCIES.includes(b.currency)) return Response.json({ error: "bad currency" }, { status: 400 });
    if (!PRICE_TYPES.includes(b.priceType as (typeof PRICE_TYPES)[number]))
      return Response.json({ error: "bad price type" }, { status: 400 });

    const item = await createItem({
      imageUrls: b.imageUrls,
      description: b.description ?? null,
      title: b.title,
      category: b.category,
      material: b.material,
      sizeCm: b.sizeCm ? Number(b.sizeCm) : null,
      originStyle: b.originStyle,
      notes: b.notes,
      price,
      currency: b.currency,
      priceType: b.priceType,
      sellerName: b.sellerName,
      market: b.market,
      city: b.city,
      observedAt: b.observedAt,
      userId: user.id,
      source: "field",
    });
    return Response.json({ item });
  } catch (err) {
    return errorResponse(err);
  }
}
