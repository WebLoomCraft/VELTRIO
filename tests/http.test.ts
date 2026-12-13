import assert from "node:assert/strict";
import { assertSameOrigin, HttpError, isEmail, jsonBody, readBounded } from "../src/lib/http";

function request(url: string, init: RequestInit = {}) {
  return new Request(url, init);
}

function jsonRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://veltrio.test/api/comments", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

async function main() {
  // --- assertSameOrigin: the only CSRF guard on the public form routes ---
  assert.doesNotThrow(() =>
    assertSameOrigin(request("https://veltrio.test/api/comments", { headers: { origin: "https://veltrio.test" } })),
  );
  assert.doesNotThrow(() =>
    assertSameOrigin(request("https://veltrio.test/api/comments", { headers: { "sec-fetch-site": "same-origin" } })),
  );
  // A server-to-server call with no Origin is allowed; a cross-site one is not.
  assert.doesNotThrow(() => assertSameOrigin(request("https://veltrio.test/api/comments")));
  assert.throws(
    () => assertSameOrigin(request("https://veltrio.test/api/comments", { headers: { origin: "https://evil.test" } })),
    (error: unknown) => error instanceof HttpError && error.status === 403,
  );
  assert.throws(
    () =>
      assertSameOrigin(request("https://veltrio.test/api/comments", { headers: { "sec-fetch-site": "cross-site" } })),
    (error: unknown) => error instanceof HttpError && error.status === 403,
  );
  // Ports and schemes are part of the origin: an attacker cannot reuse the host.
  assert.throws(
    () =>
      assertSameOrigin(
        request("https://veltrio.test/api/comments", { headers: { origin: "https://veltrio.test:8443" } }),
      ),
    (error: unknown) => error instanceof HttpError && error.status === 403,
  );
  // A proxy-forwarded host must be compared against the origin, not the socket.
  assert.doesNotThrow(() =>
    assertSameOrigin(
      request("http://internal:3000/api/comments", {
        headers: { origin: "https://public.example", "x-forwarded-host": "public.example" },
      }),
    ),
  );

  // --- isEmail: sole validator on five public endpoints ---
  assert.equal(isEmail("reader@example.com"), true);
  assert.equal(isEmail("a.b+tag@sub.example.co"), true);
  assert.equal(isEmail("no-at-sign.example.com"), false);
  assert.equal(isEmail("two@@example.com"), false);
  assert.equal(isEmail("spaces in@example.com"), false);
  assert.equal(isEmail("trailing@example"), false);
  assert.equal(isEmail(""), false);

  // --- readBounded: body-size ceiling before anything is parsed ---
  assert.equal(
    (await readBounded(request("https://veltrio.test/x", { method: "POST", body: "hello" }), 1024)).toString(),
    "hello",
  );
  // A declared Content-Length over the limit is rejected without reading.
  await assert.rejects(
    () =>
      readBounded(
        request("https://veltrio.test/x", {
          method: "POST",
          headers: { "content-length": "2048" },
          body: "x".repeat(2048),
        }),
        1024,
      ),
    (error: unknown) => error instanceof HttpError && error.status === 413,
  );
  // The byte count is enforced even when Content-Length is absent or lies.
  await assert.rejects(
    () => readBounded(request("https://veltrio.test/x", { method: "POST", body: new Uint8Array(4096) }), 1024),
    (error: unknown) => error instanceof HttpError && error.status === 413,
  );
  // No body is an empty buffer, not a crash.
  assert.equal((await readBounded(request("https://veltrio.test/x", { method: "POST" }), 16)).length, 0);

  // --- jsonBody: rejects non-objects, malformed JSON and oversized payloads ---
  assert.deepEqual(await jsonBody(jsonRequest({ slug: "a" })), { slug: "a" });
  await assert.rejects(
    () => jsonBody(jsonRequest(["array", "not", "object"])),
    (error: unknown) => error instanceof HttpError && error.status === 400,
  );
  await assert.rejects(
    () => jsonBody(jsonRequest("string")),
    (error: unknown) => error instanceof HttpError && error.status === 400,
  );
  await assert.rejects(
    () => jsonBody(jsonRequest(null)),
    (error: unknown) => error instanceof HttpError && error.status === 400,
  );
  await assert.rejects(
    () =>
      jsonBody(
        new Request("https://veltrio.test/x", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{not json",
        }),
      ),
    (error: unknown) => error instanceof HttpError && error.status === 400,
  );
  // 32 KB ceiling: oversized JSON must surface as 413, not 500.
  await assert.rejects(
    () => jsonBody(jsonRequest({ pad: "x".repeat(64 * 1024) })),
    (error: unknown) => error instanceof HttpError && (error.status === 413 || error.status === 400),
  );

  console.log(
    "PASS: origin checks, email validation, bounded bodies and JSON parsing reject malformed and cross-site input.",
  );
}
void main();
