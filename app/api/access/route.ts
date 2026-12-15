import { getAccess } from "@/lib/access";
import { errorResponse } from "@/lib/http";
import { stripeEnabled, stripeTestMode } from "@/lib/stripe";

export async function GET() {
  try {
    const access = await getAccess();
    return Response.json({
      access,
      payLink: process.env.PAY_LINK_URL || null,
      payTelegram: process.env.PAY_TELEGRAM || null,
      stripe: stripeEnabled() ? { test: stripeTestMode() } : null,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
