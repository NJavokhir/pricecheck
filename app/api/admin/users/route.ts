import { createUser, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export async function GET() {
  try {
    await requireUser("admin");
    const users = await sql`
      SELECT u.id, u.email, u.name, u.role, u.created_at,
             (SELECT count(*)::int FROM items i WHERE i.created_by = u.id) AS items
      FROM users u ORDER BY u.created_at`;
    return Response.json({ users });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireUser("admin");
    const { email, password, name, role } = (await req.json()) as {
      email?: string;
      password?: string;
      name?: string;
      role?: string;
    };
    if (!email || !password || password.length < 6) return Response.json({ error: "email and password (6+) required" }, { status: 400 });
    const user = await createUser(email, password, name || null, role === "admin" ? "admin" : "contributor");
    return Response.json({ user });
  } catch (err) {
    return errorResponse(err);
  }
}
