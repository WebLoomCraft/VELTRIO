import assert from "node:assert/strict";
import { hashPassword, isSessionToken, throttleLimit, validatePassword, verifyPassword } from "../src/lib/admin-auth";

function assertHttpError(fn: () => unknown, status: number) {
  assert.throws(fn, (error: unknown) => error instanceof Error && (error as { status?: number }).status === status);
}

async function main() {
  // --- scrypt hashing: format, salt uniqueness, verification ---
  const hash = await hashPassword("correct horse battery staple");
  const [algorithm, salt, key] = hash.split("$");
  assert.equal(algorithm, "scrypt");
  assert.match(salt, /^[a-f0-9]{48}$/);
  assert.match(key, /^[a-f0-9]{128}$/);
  // The plaintext must never appear in the stored value.
  assert.equal(hash.includes("correct horse"), false);
  assert.equal(await verifyPassword("correct horse battery staple", hash), true);
  assert.equal(await verifyPassword("correct horse battery stapl", hash), false);
  assert.equal(await verifyPassword("", hash), false);
  // Per-hash salt: identical passwords must not produce identical hashes.
  const second = await hashPassword("correct horse battery staple");
  assert.notEqual(second, hash);
  assert.equal(await verifyPassword("correct horse battery staple", second), true);

  // Malformed stored hashes are rejected instead of throwing.
  for (const bad of ["", "not-a-hash", "scrypt$onlysalt", "bcrypt$salt$key", "scrypt$$key"]) {
    assert.equal(await verifyPassword("anything", bad), false, `malformed hash should not verify: ${bad}`);
  }

  // --- validatePassword: length policy ---
  assert.equal(validatePassword("a".repeat(12)), "a".repeat(12));
  assert.equal(validatePassword("a".repeat(128)), "a".repeat(128));
  assertHttpError(() => validatePassword("short"), 400);
  assertHttpError(() => validatePassword("a".repeat(11)), 400);
  assertHttpError(() => validatePassword("a".repeat(129)), 400);
  assertHttpError(() => validatePassword(undefined), 400);
  assertHttpError(() => validatePassword(123456789012), 400);

  // --- isSessionToken: cookie shape gate before any database lookup ---
  assert.equal(isSessionToken("a".repeat(64)), true);
  assert.equal(isSessionToken("f".repeat(64)), true);
  assert.equal(isSessionToken("a".repeat(63)), false);
  assert.equal(isSessionToken("a".repeat(65)), false);
  assert.equal(isSessionToken("A".repeat(64)), false, "tokens are lowercase hex only");
  assert.equal(isSessionToken("g".repeat(64)), false);
  assert.equal(isSessionToken(undefined), false);
  assert.equal(isSessionToken(""), false);
  // A SQL- or path-shaped value must never reach a query.
  assert.equal(isSessionToken("'; drop table admins; --"), false);

  // --- throttleLimit: engagement scopes must not reuse a credential ceiling ---
  assert.equal(throttleLimit("login"), 8);
  assert.equal(throttleLimit("recover"), 8);
  assert.equal(throttleLimit("settings"), 8);
  // The regression this guards: likes and comments are per-title, so a reader
  // acting normally must not be rate limited like a password guesser.
  assert.ok(throttleLimit("likes") > throttleLimit("login"), "likes need more headroom than login");
  assert.ok(
    throttleLimit("comments") > throttleLimit("contact"),
    "comments need more headroom than a one-off contact form",
  );
  assert.ok(throttleLimit("webhook") >= 100, "provider webhooks must not be throttled like a human");
  // Every scope is defined and positive; an unknown scope gets a safe default.
  for (const scope of [
    "login",
    "recover",
    "settings",
    "contact",
    "removal",
    "reports",
    "comments",
    "likes",
    "webhook",
    "unknown-scope",
  ]) {
    assert.ok(throttleLimit(scope) > 0, `${scope} must have a positive ceiling`);
  }
  assert.equal(throttleLimit("unknown-scope"), 10);

  console.log(
    "PASS: scrypt hashes round-trip, malformed hashes fail closed, tokens are shape-checked and scopes have distinct ceilings.",
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
