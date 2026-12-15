import { requireUser } from "@/lib/auth";
import { newPassCode } from "@/lib/access";
import { sql } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { getRates } from "@/lib/currency";
import { PAY_METHODS, PLANS, type PlanId } from "@/lib/plans";
import { CURRENCIES, type Currency } from "@/lib/categories";

/** List passes: admins see all, team members see the ones they sold. */
export async function GET() {
  try {
    const user = await requireUser();
    const all = user.role === "admin";
    const passes = await sql`
      SELECT p.id, p.code, p.plan, p.days, p.amount, p.currency, p.amount_usd, p.method, p.country, p.note,
             p.activated_at, p.expires_at, p.created_at, cardinality(p.devices) AS device_count, u.email AS sold_by_email, u.name AS sold_by_name
      FROM passes p LEFT JOIN users u ON u.id = p.sold_by
      WHERE (${all}::boolean OR p.sold_by = ${user.id})
      ORDER BY p.created_at DESC LIMIT 300`;
    return Response.json({ passes });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Record a sale (team member received money) and issue a pass code. */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = (await req.json()) as { plan?: string; amount?: number | string; currency?: string; method?: string; country?: string; note?: string };
    const plan = b.plan as PlanId;
    if (!(plan in PLANS)) return Response.json({ error: "bad plan" }, { status: 400 });
    const currency = (CURRENCIES as readonly string[]).includes(b.currency ?? "") ? (b.currency as Currency) : "USD";
    const method = (PAY_METHODS as readonly string[]).includes(b.method ?? "") ? b.method! : "other";
    const amount = Number(b.amount ?? PLANS[plan].usd);
    if (!(amount >= 0)) return Response.json({ error: "bad amount" }, { status: 400 });
    const rates = await getRates();
    const amountUsd = Math.round(((amount * rates[currency]) / rates.USD) * 100) / 100;

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = newPassCode();
      const rows = await sql`
        INSERT INTO passes (code, plan, days, amount, currency, amount_usd, method, country, note, sold_by)
        VALUES (${code}, ${plan}, ${PLANS[plan].days}, ${amount}, ${currency}, ${amountUsd}, ${method},
                ${b.country?.trim() || null}, ${b.note?.trim() || null}, ${user.id})
        ON CONFLICT (code) DO NOTHING
        RETURNING id, code, plan, days, amount, currency, amount_usd`;
      if (rows[0]) return Response.json({ pass: rows[0] });
    }
    return Response.json({ error: "could not generate code" }, { status: 500 });
  } catch (err) {
    return errorResponse(err);
  }
}
