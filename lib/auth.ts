import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { sql } from "./db";

export type SessionUser = { id: number; email: string; name: string | null; role: "admin" | "contributor" };

const COOKIE = "pc_session";
const MAX_AGE = 30 * 24 * 3600;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(s);
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return { id: payload.id as number, email: payload.email as string, name: (payload.name as string) ?? null, role: payload.role as SessionUser["role"] };
  } catch {
    return null;
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function requireUser(role?: "admin"): Promise<SessionUser> {
  const user = await getSession();
  if (!user) throw new HttpError(401, "Unauthorized");
  if (role === "admin" && user.role !== "admin") throw new HttpError(403, "Forbidden");
  return user;
}

export async function verifyCredentials(email: string, password: string): Promise<SessionUser | null> {
  const rows = await sql`SELECT id, email, name, role, password_hash FROM users WHERE lower(email) = lower(${email}) LIMIT 1`;
  const u = rows[0];
  if (!u) return null;
  const ok = await bcrypt.compare(password, u.password_hash);
  if (!ok) return null;
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}

export async function createUser(email: string, password: string, name: string | null, role: "admin" | "contributor") {
  const hash = await bcrypt.hash(password, 10);
  const rows = await sql`
    INSERT INTO users (email, name, password_hash, role)
    VALUES (${email.toLowerCase().trim()}, ${name}, ${hash}, ${role})
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name, role = EXCLUDED.role
    RETURNING id, email, name, role`;
  return rows[0] as SessionUser;
}
