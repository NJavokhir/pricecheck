import { getRates } from "@/lib/currency";

export async function GET() {
  return Response.json(await getRates(), { headers: { "Cache-Control": "public, s-maxage=21600" } });
}
