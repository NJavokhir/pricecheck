import Stripe from "stripe";

let client: Stripe | null = null;

/** PRICECHECK_STRIPE_SECRET_KEY (live account) takes precedence over the Marketplace sandbox key. */
function secretKey() {
  return (process.env.PRICECHECK_STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY || "").replace(/^\uFEFF/, "").trim();
}

export function stripeEnabled() {
  return !!secretKey();
}

export function getStripe() {
  if (!client) {
    const key = secretKey();
    if (!key) throw new Error("Stripe secret key is not set");
    client = new Stripe(key);
  }
  return client;
}

export function stripeTestMode() {
  return secretKey().includes("_test_");
}
