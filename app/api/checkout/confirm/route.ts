import { getStripe } from "@/lib/stripe";
import { newPassCode, redeemPass } from "@/lib/access";
import { sql } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { PLANS, type PlanId } from "@/lib/plans";

/** After Stripe redirects back: verify the session is paid, issue a pass once, activate it on this device. */
export async function POST(req: Request) {
  try {
    const { sessionId } = (await req.json()) as { sessionId?: string };
    if (!sessionId || !sessionId.startsWith("cs_")) return Response.json({ ok: false, error: "not_found" }, { status: 400 });
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") return Response.json({ ok: false, error: "not_paid" }, { status: 402 });

    const plan = (session.metadata?.plan ?? "") as PlanId;
    if (!(plan in PLANS)) return Response.json({ ok: false, error: "not_found" }, { status: 400 });
    const amount = (session.amount_total ?? Math.round(PLANS[plan].usd * 100)) / 100;
    const country = session.customer_details?.address?.country ?? null;

    let [row] = await sql`SELECT code FROM passes WHERE stripe_session = ${session.id}`;
    for (let i = 0; !row && i < 5; i++) {
      [row] = await sql`
        INSERT INTO passes (code, plan, days, amount, currency, amount_usd, method, country, note, stripe_session)
        VALUES (${newPassCode()}, ${plan}, ${PLANS[plan].days}, ${amount}, 'USD', ${amount}, 'stripe', ${country},
                ${session.livemode ? "stripe live" : "stripe test"}, ${session.id})
        ON CONFLICT DO NOTHING
        RETURNING code`;
      if (!row) [row] = await sql`SELECT code FROM passes WHERE stripe_session = ${session.id}`;
    }
    if (!row) return Response.json({ ok: false, error: "not_found" }, { status: 500 });

    const r = await redeemPass(row.code);
    return Response.json(r.ok ? { ...r, code: row.code } : r, { status: r.ok ? 200 : 400 });
  } catch (err) {
    return errorResponse(err);
  }
}
