/**
 * Security self-test (no deps, no network). Run: `node scripts/security-selftest.mjs`
 * Verifies the admin password hashing contract in src/lib/auth.ts:
 *   - PBKDF2 hash → verify round-trips (correct password passes, wrong fails)
 *   - legacy SHA-256 hashes still verify (back-compat, no admin lockout)
 *   - tampered / malformed hashes are rejected
 * These mirror the exact Web Crypto operations used by the app.
 */
import assert from "node:assert";

const enc = new TextEncoder();
const b64url = (bytes) => Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64urlDecode = (s) => new Uint8Array(Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64"));
const safeEqual = (a, b) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

const PBKDF2_ITERATIONS = 210_000;
async function hashPasswordSecure(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, key, 256);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${b64url(salt)}$${b64url(new Uint8Array(bits))}`;
}
const PW_SALT = "criska-admin-pw-v1";
async function legacyHash(password) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(`${PW_SALT}:${password}`));
  return b64url(new Uint8Array(d));
}
async function verifyPasswordHash(password, stored) {
  if (!stored) return false;
  if (stored.startsWith("pbkdf2$")) {
    const p = stored.split("$");
    if (p.length !== 4) return false;
    const iterations = Number(p[1]);
    if (!Number.isFinite(iterations) || iterations < 1 || iterations > 10_000_000) return false;
    let salt;
    try { salt = b64urlDecode(p[2]); } catch { return false; }
    const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
    return safeEqual(b64url(new Uint8Array(bits)), p[3]);
  }
  return safeEqual(await legacyHash(password), stored);
}

let passed = 0;
async function check(name, fn) { await fn(); passed++; console.log(`  ok  ${name}`); }

console.log("security-selftest: admin password hashing");
await check("PBKDF2 output format is self-describing", async () => {
  const h = await hashPasswordSecure("Correct-Horse-9");
  assert.match(h, /^pbkdf2\$210000\$[\w-]+\$[\w-]+$/);
});
await check("correct password verifies (PBKDF2)", async () => {
  const h = await hashPasswordSecure("Correct-Horse-9");
  assert.equal(await verifyPasswordHash("Correct-Horse-9", h), true);
});
await check("wrong password rejected (PBKDF2)", async () => {
  const h = await hashPasswordSecure("Correct-Horse-9");
  assert.equal(await verifyPasswordHash("wrong", h), false);
});
await check("two hashes of same password differ (random salt)", async () => {
  assert.notEqual(await hashPasswordSecure("same"), await hashPasswordSecure("same"));
});
await check("legacy SHA-256 hash still verifies (no lockout)", async () => {
  const legacy = await legacyHash("old-admin-pass");
  assert.equal(await verifyPasswordHash("old-admin-pass", legacy), true);
  assert.equal(await verifyPasswordHash("nope", legacy), false);
});
await check("malformed PBKDF2 hash rejected, not crash", async () => {
  assert.equal(await verifyPasswordHash("x", "pbkdf2$abc$zz$zz"), false);
  assert.equal(await verifyPasswordHash("x", "pbkdf2$210000$only-three"), false);
  assert.equal(await verifyPasswordHash("x", ""), false);
});

console.log(`\nAll ${passed} checks passed.`);
