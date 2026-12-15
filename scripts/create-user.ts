// Usage: npm run user:create -- <email> <password> [admin|contributor] [name]
import { config } from "dotenv";
config({ path: ".env.local" });
import bcrypt from "bcryptjs";
import { sql } from "../lib/db";

async function main() {
  const [email, password, role = "contributor", ...nameParts] = process.argv.slice(2);
  if (!email || !password) {
    console.error("Usage: npm run user:create -- <email> <password> [admin|contributor] [name]");
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 10);
  const name = nameParts.join(" ") || null;
  const [u] = await sql`
    INSERT INTO users (email, name, password_hash, role)
    VALUES (${email.toLowerCase()}, ${name}, ${hash}, ${role === "admin" ? "admin" : "contributor"})
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role, name = coalesce(EXCLUDED.name, users.name)
    RETURNING id, email, role`;
  console.log("User ready:", u);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
