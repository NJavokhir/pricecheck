import { getStripe } from "@/lib/stripe";
import { getDeviceId } from "@/lib/access";
import { errorResponse } from "@/lib/http";
import { PLANS, type PlanId } from "@/lib/plans";

const NAMES: Record<PlanId, string> = {
  "24h": "PriceCheck · 24-hour pass",
  "7d": "PriceCheck · 7-day pass",
  premium: "PriceCheck · 30-day Premium",
};

/** Creates a Stripe Checkout Session for a pass and returns its hosted URL. */
export async function POST(req: Request) {
  try {
    const { plan, lang } = (await req.json()) as { plan?: string; lang?: string };
    if (!plan || !(plan in PLANS)) return Response.json({ error: "bad plan" }, { status: 400 });
    const p = plan as PlanId;
    const deviceId = (await getDeviceId(true))!;
    const origin = new URL(req.url).origin;
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: Math.round(PLANS[p].usd * 100),
            product_data: { name: NAMES[p], description: `Unlimited souvenir price checks for ${PLANS[p].days} day(s)` },
          },
        },
      ],
      locale: lang === "ru" ? "ru" : "en",
      metadata: { plan: p, deviceId, app: "pricecheck" },
      // Card statement shows "<ACCOUNT>* PRICECHECK" so tourists recognise the charge.
      payment_intent_data: { statement_descriptor_suffix: "PRICECHECK", metadata: { plan: p, app: "pricecheck" } },
      success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?checkout=cancel`,
    });
    return Response.json({ url: session.url });
  } catch (err) {
    return errorResponse(err);
  }
}
