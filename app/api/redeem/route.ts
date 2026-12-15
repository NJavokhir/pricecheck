import { redeemPass } from "@/lib/access";
import { sql } from "@/lib/db";
import { errorResponse, ipHash } from "@/lib/http";

export async function POST(req: Request) {
  try {
    const { code } = (await req.json()) as { code?: string };
    if (!code || code.length < 4) return Response.json({ ok: false, error: "not_found" }, { status: 400 });
    // Basic brute-force guard: 10 failed attempts per IP per hour.
    const ip = ipHash(req);
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM events WHERE name = 'redeem_fail' AND ip_hash = ${ip} AND created_at > now() - interval '1 hour'`;
    if (n >= 10) return Response.json({ ok: false, error: "too_many" }, { status: 429 });
    const r = await redeemPass(code);
    await sql`INSERT INTO events (name, data, ip_hash) VALUES (${r.ok ? "redeem_ok" : "redeem_fail"}, ${JSON.stringify({ code: code.slice(0, 12) })}, ${ip})`;
    return Response.json(r, { status: r.ok ? 200 : 400 });
  } catch (err) {
    return errorResponse(err);
  }
}
