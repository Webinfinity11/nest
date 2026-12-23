/**
 * One admin account: ADMIN_PASSWORD (and optionally ADMIN_USERNAME, default "admin") from the environment.
 * The session is a signed cookie `<expiry>.<hmac>`; AUTH_SECRET signs it. Web Crypto only, so Proxy can verify it too.
 */
export const SESSION_COOKIE = "nest_admin";
export const SESSION_DAYS = 7;

const enc = new TextEncoder();

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set (at least 32 characters)");
  return s;
}

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function authConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32);
}

/** Compares digests rather than the raw strings so the time taken does not depend on the password. */
export async function checkCredentials(username: string, password: string): Promise<boolean> {
  if (!authConfigured()) return false;
  const user = process.env.ADMIN_USERNAME || "admin";
  const [a, b, c, d] = await Promise.all([hmac(`u:${username}`), hmac(`u:${user}`), hmac(`p:${password}`), hmac(`p:${process.env.ADMIN_PASSWORD}`)]);
  return same(a, b) && same(c, d);
}

export async function createSession(): Promise<string> {
  const exp = Date.now() + SESSION_DAYS * 86_400_000;
  return `${exp}.${await hmac(`session:${exp}`)}`;
}

export async function verifySession(token: string | undefined): Promise<boolean> {
  if (!token || !authConfigured()) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return same(sig, await hmac(`session:${exp}`));
}
