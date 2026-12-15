import { sql } from "@/lib/db";
import { errorResponse, ipHash } from "@/lib/http";
import { getDeviceId } from "@/lib/access";

const ALLOWED = new Set(["plan_click", "feedback", "paid_price", "pay_link_click", "paywall_view", "checkout_start"]);

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { name?: string; scanId?: number; data?: Record<string, unknown> };
    if (!body.name || !ALLOWED.has(body.name)) return Response.json({ error: "bad event" }, { status: 400 });
    const deviceId = await getDeviceId(false);
    const data = JSON.stringify({ ...(body.data ?? {}), scanId: body.scanId ?? null, deviceId }).slice(0, 2000);
    await sql`INSERT INTO events (name, data, ip_hash) VALUES (${body.name}, ${data}, ${ipHash(req)})`;
    if (body.scanId && (body.name === "feedback" || body.name === "paid_price")) {
      await sql`UPDATE scans SET feedback = coalesce(feedback, '{}'::jsonb) || ${JSON.stringify({ [body.name]: body.data })}::jsonb WHERE id = ${body.scanId}`;
    }
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
