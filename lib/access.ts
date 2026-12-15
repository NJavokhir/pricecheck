import { randomUUID, randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";
import { getSession } from "./auth";
import { FREE_SCANS } from "./plans";

const DEVICE_COOKIE = "pc_device";
const PASS_COOKIE = "pc_pass";
const YEAR = 365 * 24 * 3600;

export type Access =
  | { unlimited: true; reason: "team" | "pass"; pass?: { code: string; plan: string; expiresAt: string } }
  | { unlimited: false; used: number; freeLimit: number; freeLeft: number };

/** Anonymous per-browser id used for the free-scan quota. */
export async function getDeviceId(create = true): Promise<string | null> {
  const store = await cookies();
  let id = store.get(DEVICE_COOKIE)?.value ?? null;
  if (!id && create) {
    id = randomUUID();
    store.set(DEVICE_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: YEAR });
  }
  return id;
}

export async function getAccess(): Promise<Access> {
  if (await getSession()) return { unlimited: true, reason: "team" };
  const store = await cookies();
  const code = store.get(PASS_COOKIE)?.value;
  if (code) {
    const [p] = await sql`SELECT code, plan, expires_at FROM passes WHERE code = ${code} AND expires_at > now()`;
    if (p) return { unlimited: true, reason: "pass", pass: { code: p.code, plan: p.plan, expiresAt: new Date(p.expires_at).toISOString() } };
  }
  const deviceId = await getDeviceId(false);
  const used = deviceId ? Number((await sql`SELECT count(*)::int AS n FROM scans WHERE device_id = ${deviceId}`)[0].n) : 0;
  return { unlimited: false, used, freeLimit: FREE_SCANS, freeLeft: Math.max(0, FREE_SCANS - used) };
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newPassCode() {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `PC-${s}`;
}

export function normalizeCode(raw: string) {
  const c = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return c.startsWith("PC") ? `PC-${c.slice(2)}` : `PC-${c}`;
}

export type RedeemResult = { ok: true; plan: string; expiresAt: string } | { ok: false; error: "not_found" | "expired" | "device_limit" };

/** Activates a pass on this browser. A pass can be used on up to 2 devices. */
export async function redeemPass(rawCode: string): Promise<RedeemResult> {
  const code = normalizeCode(rawCode);
  const [p] = await sql`SELECT id, code, plan, days, devices, activated_at, expires_at FROM passes WHERE code = ${code}`;
  if (!p) return { ok: false, error: "not_found" };
  if (p.expires_at && new Date(p.expires_at) < new Date()) return { ok: false, error: "expired" };
  const deviceId = (await getDeviceId(true))!;
  const devices: string[] = p.devices ?? [];
  if (!devices.includes(deviceId) && devices.length >= 2) return { ok: false, error: "device_limit" };

  const [u] = await sql`
    UPDATE passes SET
      devices = CASE WHEN ${deviceId} = ANY(devices) THEN devices ELSE array_append(devices, ${deviceId}) END,
      activated_at = coalesce(activated_at, now()),
      expires_at = coalesce(expires_at, now() + make_interval(days => ${p.days}::int))
    WHERE id = ${p.id}
    RETURNING plan, expires_at`;
  const store = await cookies();
  store.set(PASS_COOKIE, code, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 40 * 24 * 3600 });
  return { ok: true, plan: u.plan, expiresAt: new Date(u.expires_at).toISOString() };
}
