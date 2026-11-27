/** Minimal, dependency-free signed-session for the admin panel.
 *  Works in both Node and Edge runtimes (Web Crypto, no Buffer).
 *
 *  Token format:  `<exp>.<fp>.<sig>`
 *    exp = expiry epoch ms
 *    fp  = password fingerprint (changes whenever the admin password changes,
 *          so a password reset invalidates every previously-issued session)
 *    sig = HMAC-SHA256("<exp>.<fp>") keyed by ADMIN_SESSION_SECRET
 */

export const SESSION_COOKIE = "criska_admin";
const TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const DEFAULT_SECRET = "criska-dev-secret-change-me";
const SECRET = process.env.ADMIN_SESSION_SECRET || DEFAULT_SECRET;

/**
 * True when no real ADMIN_SESSION_SECRET is configured (the hardcoded dev default
 * is in use). The verify path uses this to FAIL CLOSED in production — otherwise
 * a deploy missing the secret would accept cookies signed with a publicly-known
 * key, i.e. forgeable admin sessions.
 */
export const USING_DEFAULT_SECRET = SECRET === DEFAULT_SECRET;

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(s: string): Uint8Array<ArrayBuffer> {
  let t = s.replace(/-/g, "+").replace(/_/g, "/");
  while (t.length % 4) t += "=";
  const bin = atob(t);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return b64url(new Uint8Array(sig));
}

/** Public signing helper (used to derive the password fingerprint). */
export async function sessionSign(data: string): Promise<string> {
  return hmac(data);
}

/**
 * LEGACY hash — SHA-256 over a fixed application salt + password.
 * Fast and therefore brute-forceable; kept ONLY to verify pre-existing stored
 * hashes. New passwords are hashed with PBKDF2 via `hashPasswordSecure`, and a
 * password reset upgrades the stored hash to the PBKDF2 format.
 */
const PW_SALT = "criska-admin-pw-v1";
export async function hashPassword(password: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(`${PW_SALT}:${password}`));
  return b64url(new Uint8Array(digest));
}

/**
 * Proper password hashing — PBKDF2-HMAC-SHA256 with a random 16-byte salt and a
 * high iteration count. Runs in both Node and Edge (Web Crypto). Output format:
 *   `pbkdf2$<iterations>$<saltB64url>$<hashB64url>`
 * Self-describing so the iteration count can be raised later without breaking
 * verification of older hashes.
 */
const PBKDF2_ITERATIONS = 210_000;

export async function hashPasswordSecure(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${b64url(salt)}$${b64url(new Uint8Array(bits))}`;
}

/** True when a stored hash is in the old (weak) SHA-256 format and should be upgraded. */
export function isLegacyPasswordHash(stored: string): boolean {
  return !stored.startsWith("pbkdf2$");
}

/**
 * Verify a password against a stored hash of EITHER format (constant-time).
 * PBKDF2 hashes are verified with their own embedded salt/iterations; anything
 * else is treated as a legacy SHA-256 hash.
 */
export async function verifyPasswordHash(password: string, stored: string): Promise<boolean> {
  if (!stored) return false;
  if (stored.startsWith("pbkdf2$")) {
    const parts = stored.split("$");
    if (parts.length !== 4) return false;
    const iterations = Number(parts[1]);
    if (!Number.isFinite(iterations) || iterations < 1 || iterations > 10_000_000) return false;
    let salt: Uint8Array<ArrayBuffer>;
    try {
      salt = b64urlDecode(parts[2]);
    } catch {
      return false;
    }
    const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
      key,
      256,
    );
    return safeEqual(b64url(new Uint8Array(bits)), parts[3]);
  }
  // Legacy fixed-salt SHA-256.
  return safeEqual(await hashPassword(password), stored);
}

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Issue a session bound to the given password fingerprint. Each session carries
 * a unique id (jti) so it can be individually revoked at logout.
 * Token format: `<exp>.<fp>.<jti>.<sig>`.
 */
export async function signSession(fingerprint: string): Promise<string> {
  const exp = String(Date.now() + TTL_MS);
  const jti = crypto.randomUUID().replace(/-/g, "");
  const payload = `${exp}.${fingerprint}.${jti}`;
  const sig = await hmac(payload);
  return `${payload}.${sig}`;
}

export type SessionClaims = { exp: number; fp: string; jti: string };

/** Verify signature + expiry (cheap, no DB). Returns claims or null. */
export async function parseSession(token: string | undefined | null): Promise<SessionClaims | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [exp, fp, jti, sig] = parts;
  if (!exp || !fp || !jti || !sig) return null;
  if (!Number.isFinite(Number(exp)) || Number(exp) < Date.now()) return null;
  const expected = await hmac(`${exp}.${fp}.${jti}`);
  if (!safeEqual(expected, sig)) return null;
  return { exp: Number(exp), fp, jti };
}

/** Backwards-compatible boolean — signature + expiry only (no freshness check). */
export async function verifySession(token: string | undefined | null): Promise<boolean> {
  return (await parseSession(token)) !== null;
}
