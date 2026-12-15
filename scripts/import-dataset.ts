/**
 * Import a souvenir dataset into PriceCheck.
 *
 * Usage:  npm run import -- <dataset-folder> [--dry-run] [--concurrency=3]
 *
 * Folder layout:
 *   dataset/items.csv
 *   dataset/images/0001_a.jpg ...
 *
 * CSV columns (header row required, see dataset-template/items.csv):
 *   item_id*, images* (";"-separated file names), title, category, material, size_cm,
 *   price*, currency* (UZS|USD|EUR|RUB), price_type* (asking|negotiated|sold|online),
 *   city, seller_name, market, date (YYYY-MM-DD), notes
 *
 * Rows with the same item_id become one item with several price observations.
 * Re-running is safe: items whose item_id was already imported are skipped.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { sql } from "../lib/db";
import { addObservation, createItem, uploadImage } from "../lib/ingest";
import { getRates } from "../lib/currency";
import { CATEGORIES, CURRENCIES, PRICE_TYPES, type Currency } from "../lib/categories";

type Row = Record<string, string>;

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--"));
const dryRun = args.includes("--dry-run");
const concurrency = Number(args.find((a) => a.startsWith("--concurrency="))?.split("=")[1] ?? 3);

function mime(file: string) {
  const ext = path.extname(file).toLowerCase();
  return ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
}

function normCurrency(c: string): Currency {
  const u = (c || "UZS").trim().toUpperCase().replace("SUM", "UZS").replace("SOM", "UZS").replace("SO'M", "UZS");
  return (CURRENCIES as readonly string[]).includes(u) ? (u as Currency) : "UZS";
}

function normPriceType(p: string) {
  const v = (p || "asking").trim().toLowerCase();
  return (PRICE_TYPES as readonly string[]).includes(v) ? v : "asking";
}

function normCategory(c: string) {
  const v = (c || "").trim().toLowerCase();
  return (CATEGORIES as readonly string[]).includes(v) ? v : null;
}

async function main() {
  if (!dir) throw new Error("Usage: npm run import -- <dataset-folder> [--dry-run]");
  const csvPath = path.join(dir, "items.csv");
  const rows = parse(readFileSync(csvPath), { columns: true, skip_empty_lines: true, trim: true, bom: true }) as Row[];

  // Group rows by item_id
  const groups = new Map<string, Row[]>();
  const problems: string[] = [];
  rows.forEach((r, i) => {
    const line = i + 2;
    if (!r.item_id) return problems.push(`line ${line}: missing item_id`);
    if (!Number(String(r.price).replace(/[\s,]/g, ""))) problems.push(`line ${line}: bad price "${r.price}"`);
    const imgs = (r.images || "").split(/[;|]/).map((s) => s.trim()).filter(Boolean);
    if (!groups.has(r.item_id) && !imgs.length) problems.push(`line ${line}: no images`);
    for (const img of imgs) {
      const p = path.join(dir, "images", img);
      if (!existsSync(p)) problems.push(`line ${line}: image not found ${p}`);
    }
    groups.set(r.item_id, [...(groups.get(r.item_id) ?? []), r]);
  });

  console.log(`${rows.length} rows → ${groups.size} items`);
  if (problems.length) {
    console.log(`\n${problems.length} problem(s):\n  ` + problems.slice(0, 50).join("\n  "));
  }
  if (dryRun) return;

  const existing = new Set((await sql`SELECT external_id FROM items WHERE external_id IS NOT NULL`).map((r) => r.external_id));
  const rates = await getRates();
  const todo = [...groups.entries()].filter(([id]) => !existing.has(`import:${id}`));
  console.log(`Skipping ${groups.size - todo.length} already imported. Importing ${todo.length}…`);

  let done = 0;
  let failed = 0;
  async function worker() {
    while (todo.length) {
      const [id, group] = todo.shift()!;
      const first = group[0];
      try {
        const files = (first.images || "").split(/[;|]/).map((s) => s.trim()).filter(Boolean).slice(0, 3);
        const urls: string[] = [];
        for (const f of files) {
          const p = path.join(dir!, "images", f);
          if (!existsSync(p)) continue;
          urls.push(await uploadImage(readFileSync(p), mime(f), "items"));
        }
        if (!urls.length) throw new Error("no images");
        const price = (r: Row) => Number(String(r.price).replace(/[\s,]/g, ""));
        const item = await createItem({
          imageUrls: urls,
          title: first.title || null,
          category: normCategory(first.category),
          material: first.material || null,
          sizeCm: first.size_cm ? Number(first.size_cm) : null,
          notes: first.notes || null,
          price: price(first),
          currency: normCurrency(first.currency),
          priceType: normPriceType(first.price_type),
          sellerName: first.seller_name || null,
          market: first.market || null,
          city: first.city || null,
          observedAt: first.date || null,
          source: "import",
          externalId: `import:${id}`,
        });
        for (const r of group.slice(1)) {
          if (!price(r)) continue;
          await addObservation(
            item.id,
            {
              price: price(r),
              currency: normCurrency(r.currency),
              priceType: normPriceType(r.price_type),
              sellerName: r.seller_name || null,
              market: r.market || null,
              city: r.city || null,
              observedAt: r.date || null,
              source: "import",
            },
            rates,
          );
        }
        done++;
        console.log(`✓ [${done}] ${id} → #${item.id} ${item.title} (${item.category})`);
      } catch (e) {
        failed++;
        console.error(`✗ ${id}:`, e instanceof Error ? e.message : e);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
  console.log(`\nDone. Imported ${done}, failed ${failed}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
