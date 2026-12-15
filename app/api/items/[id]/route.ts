import { HttpError, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { addObservation } from "@/lib/ingest";
import { CURRENCIES, PRICE_TYPES, type Currency } from "@/lib/categories";

async function loadOwned(id: number, user: { id: number; role: string }) {
  const [item] = await sql`SELECT id, created_by FROM items WHERE id = ${id}`;
  if (!item) throw new HttpError(404, "Not found");
  if (user.role !== "admin" && item.created_by !== user.id) throw new HttpError(403, "Forbidden");
  return item;
}

/** Admin: change status (approved / rejected). */
export async function PATCH(req: Request, ctx: RouteContext<"/api/items/[id]">) {
  try {
    const user = await requireUser("admin");
    const id = Number((await ctx.params).id);
    const { status } = (await req.json()) as { status?: string };
    if (!status || !["approved", "rejected", "pending"].includes(status))
      return Response.json({ error: "bad status" }, { status: 400 });
    await loadOwned(id, user);
    await sql`UPDATE items SET status = ${status} WHERE id = ${id}`;
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/items/[id]">) {
  try {
    const user = await requireUser();
    const id = Number((await ctx.params).id);
    await loadOwned(id, user);
    await sql`DELETE FROM items WHERE id = ${id}`;
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Add another price observation (same product seen at another shop). */
export async function POST(req: Request, ctx: RouteContext<"/api/items/[id]">) {
  try {
    const user = await requireUser();
    const id = Number((await ctx.params).id);
    const [item] = await sql`SELECT id FROM items WHERE id = ${id}`;
    if (!item) throw new HttpError(404, "Not found");
    const b = (await req.json()) as {
      price: number | string;
      currency: Currency;
      priceType: string;
      sellerName?: string;
      market?: string;
      city?: string;
    };
    const price = Number(b.price);
    if (!price || !CURRENCIES.includes(b.currency) || !PRICE_TYPES.includes(b.priceType as (typeof PRICE_TYPES)[number]))
      return Response.json({ error: "bad input" }, { status: 400 });
    await addObservation(id, { ...b, price, userId: user.id, source: "field" });
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
