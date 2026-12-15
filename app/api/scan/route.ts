import { sql } from "@/lib/db";
import { errorResponse, ipHash, sha256, toDataUrl } from "@/lib/http";
import { uploadImage } from "@/lib/ingest";
import { runScan, type ScanResult } from "@/lib/scan";
import { getRates } from "@/lib/currency";
import { getAccess, getDeviceId } from "@/lib/access";

export const maxDuration = 60;

const DAILY_LIMIT = Number(process.env.SCAN_DAILY_LIMIT || 40);

export async function POST(req: Request) {
  const started = Date.now();
  try {
    const form = await req.formData();
    const file = form.get("image");
    if (!(file instanceof File)) return Response.json({ error: "image is required" }, { status: 400 });
    if (file.size > 4 * 1024 * 1024) return Response.json({ error: "Image too large" }, { status: 413 });
    const lang = String(form.get("lang") || "en");
    const sellerPrice = Number(form.get("sellerPrice")) || null;
    const sellerCurrency = String(form.get("sellerCurrency") || "UZS");

    const ip = ipHash(req);
    const deviceId = await getDeviceId(true);
    const access = await getAccess();
    if (!access.unlimited && access.freeLeft <= 0) {
      await sql`INSERT INTO events (name, data, ip_hash) VALUES ('paywall_view', ${JSON.stringify({ deviceId, source: "scan" })}, ${ip})`;
      return Response.json({ error: "paywall", access }, { status: 402 });
    }
    // Abuse guard per IP (higher for paying users / team).
    const cap = access.unlimited ? DAILY_LIMIT * 5 : DAILY_LIMIT;
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM scans WHERE ip_hash = ${ip} AND created_at > now() - interval '24 hours'`;
    if (n >= cap) return Response.json({ error: "limit" }, { status: 429 });

    const buf = Buffer.from(await file.arrayBuffer());
    const contentType = file.type || "image/jpeg";
    const hash = sha256(buf);

    // Same photo scanned recently: reuse the result (saves tokens, stable answers).
    const cached = await sql`
      SELECT image_url, result FROM scans
      WHERE image_hash = ${hash} AND result IS NOT NULL AND created_at > now() - interval '3 days'
        AND (result->'description'->>'is_souvenir')::boolean IS TRUE
      ORDER BY created_at DESC LIMIT 1`;

    let result: ScanResult;
    let imageUrl: string;
    if (cached[0]) {
      result = cached[0].result as ScanResult;
      imageUrl = cached[0].image_url;
    } else {
      const [r, url] = await Promise.all([
        runScan(toDataUrl(buf, contentType)),
        uploadImage(buf, contentType, "scans", hash).catch((e) => {
          console.error("scan image upload failed", e);
          return null;
        }),
      ]);
      result = r;
      imageUrl = url ?? "";
    }

    const [row] = await sql`
      INSERT INTO scans (image_url, image_hash, ai, result, seller_price, seller_currency, lang, ip_hash, duration_ms, device_id)
      VALUES (${imageUrl}, ${hash}, ${JSON.stringify(result.description)}, ${JSON.stringify(result)},
              ${sellerPrice}, ${sellerCurrency}, ${lang}, ${ip}, ${Date.now() - started}, ${access.unlimited && access.reason === "team" ? null : deviceId})
      RETURNING id`;

    const rates = await getRates();
    const accessAfter = access.unlimited ? access : { ...access, used: access.used + 1, freeLeft: Math.max(0, access.freeLeft - 1) };
    return Response.json({ scanId: row.id, imageUrl, ...result, rates, access: accessAfter });
  } catch (err) {
    return errorResponse(err);
  }
}
