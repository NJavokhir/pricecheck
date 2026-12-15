// Quick check that the configured OpenAI model works: npm run smoke:ai -- <image-url-or-path>
import { config } from "dotenv";
config({ path: ".env.local" });
import { readFileSync, existsSync } from "node:fs";
import { describeImages, embed } from "../lib/ai";

async function main() {
  const arg = process.argv[2];
  if (!arg) throw new Error("Usage: npm run smoke:ai -- <image-url-or-path>");
  const url = existsSync(arg) ? `data:image/jpeg;base64,${readFileSync(arg).toString("base64")}` : arg;
  let t = Date.now();
  const d = await describeImages([url]);
  console.log(`describe: ${Date.now() - t}ms`, JSON.stringify(d, null, 2));
  t = Date.now();
  const v = await embed(d.search_text);
  console.log(`embed: ${Date.now() - t}ms, dims=${v.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
