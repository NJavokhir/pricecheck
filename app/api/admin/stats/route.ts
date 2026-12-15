import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export async function GET() {
  try {
    await requireUser("admin");
    const [counts] = await sql`
      SELECT (SELECT count(*)::int FROM items WHERE status = 'approved') AS items,
             (SELECT count(*)::int FROM price_observations) AS prices,
             (SELECT count(DISTINCT coalesce(seller_name, '') || '|' || coalesce(market, ''))::int
                FROM price_observations WHERE seller_name IS NOT NULL OR market IS NOT NULL) AS sellers,
             (SELECT count(*)::int FROM scans) AS scans,
             (SELECT count(*)::int FROM scans WHERE created_at > now() - interval '24 hours') AS scans_24h,
             (SELECT round(avg(duration_ms))::int FROM scans WHERE created_at > now() - interval '7 days') AS avg_scan_ms`;
    const byCategory = await sql`SELECT category, count(*)::int AS n FROM items WHERE status = 'approved' GROUP BY category ORDER BY n DESC`;
    const plans = await sql`SELECT data->>'plan' AS plan, count(*)::int AS n FROM events WHERE name = 'plan_click' GROUP BY 1 ORDER BY n DESC`;
    const feedback = await sql`SELECT data->>'value' AS value, count(*)::int AS n FROM events WHERE name = 'feedback' GROUP BY 1 ORDER BY n DESC`;
    const confidence = await sql`SELECT result->'price'->>'confidence' AS confidence, count(*)::int AS n FROM scans WHERE result IS NOT NULL GROUP BY 1`;
    const recentScans = await sql`
      SELECT id, image_url, created_at, lang, seller_price, seller_currency, duration_ms,
             result->'description'->>'title' AS title, result->'price' AS price, feedback
      FROM scans ORDER BY created_at DESC LIMIT 30`;
    const [sales] = await sql`
      SELECT count(*)::int AS passes,
             coalesce(sum(amount_usd), 0)::float AS revenue_usd,
             count(*) FILTER (WHERE activated_at IS NOT NULL)::int AS activated
      FROM passes`;
    const [funnel] = await sql`
      SELECT (SELECT count(DISTINCT device_id)::int FROM scans WHERE device_id IS NOT NULL) AS devices,
             (SELECT count(DISTINCT coalesce(data->>'deviceId', ip_hash))::int FROM events WHERE name = 'paywall_view') AS paywall,
             (SELECT count(DISTINCT coalesce(data->>'deviceId', ip_hash))::int FROM events WHERE name = 'plan_click') AS plan_click,
             (SELECT count(*)::int FROM passes WHERE activated_at IS NOT NULL) AS paid`;
    const salesByPlan = await sql`SELECT plan, count(*)::int AS n, coalesce(sum(amount_usd),0)::float AS usd FROM passes GROUP BY plan ORDER BY n DESC`;
    const salesByMethod = await sql`SELECT method, count(*)::int AS n FROM passes GROUP BY method ORDER BY n DESC`;
    return Response.json({ counts, byCategory, plans, feedback, confidence, recentScans, sales, funnel, salesByPlan, salesByMethod });
  } catch (err) {
    return errorResponse(err);
  }
}
