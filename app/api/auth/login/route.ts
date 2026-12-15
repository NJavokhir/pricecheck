import { createSession, verifyCredentials } from "@/lib/auth";
import { errorResponse } from "@/lib/http";

export async function POST(req: Request) {
  try {
    const { email, password } = (await req.json()) as { email?: string; password?: string };
    if (!email || !password) return Response.json({ error: "missing" }, { status: 400 });
    const user = await verifyCredentials(email, password);
    if (!user) return Response.json({ error: "invalid" }, { status: 401 });
    await createSession(user);
    return Response.json({ user });
  } catch (err) {
    return errorResponse(err);
  }
}
