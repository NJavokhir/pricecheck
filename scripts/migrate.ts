import { config } from "dotenv";
config({ path: ".env.local" });
import { readFileSync } from "node:fs";
import { query } from "../lib/db";

async function main() {
  const text = readFileSync("db/schema.sql", "utf8");
  const statements = text
    .split(/;\s*$/m)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const s of statements) {
    await query(s);
    console.log("✓", s.split("\n")[0].slice(0, 80));
  }
  console.log("Migration complete.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
