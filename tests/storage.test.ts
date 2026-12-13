import assert from "node:assert/strict";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, formatBytes } from "../src/lib/admin-shared";
import { hasValidSignature, validateUpload } from "../src/lib/storage";

// A real MP4 starts with a 4-byte size field, then the ASCII box type "ftyp".
function mp4(extra = "") {
  const buffer = Buffer.alloc(32);
  buffer.writeUInt32BE(32, 0);
  buffer.write("ftyp", 4, "ascii");
  buffer.write("isom", 8, "ascii");
  if (extra) buffer.write(extra, 12, "ascii");
  return buffer;
}

function assertHttpError(fn: () => unknown, status: number) {
  assert.throws(fn, (error: unknown) => {
    return error instanceof Error && (error as { status?: number }).status === status;
  });
}

function main() {
  // --- hasValidSignature: the last line of defence against a renamed file ---
  assert.equal(hasValidSignature(mp4(), "video/mp4"), true);
  // A WebM/Matroska file begins with the EBML magic number.
  const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0]);
  assert.equal(hasValidSignature(webm, "video/webm"), true);
  assert.equal(hasValidSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg"), true);
  assert.equal(hasValidSignature(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), "image/png"), true);
  const webp = Buffer.alloc(16);
  webp.write("RIFF", 0, "ascii");
  webp.write("WEBP", 8, "ascii");
  assert.equal(hasValidSignature(webp, "image/webp"), true);

  // Wrong magic bytes must fail for every accepted MIME type. This is what
  // stops `malware.exe` renamed to `clip.mp4` from being stored and served.
  const garbage = Buffer.from("<?php system($_GET['c']); ?> padding padding");
  for (const mime of ["video/mp4", "video/webm", "image/jpeg", "image/png", "image/webp"]) {
    assert.equal(hasValidSignature(garbage, mime), false, `garbage must not pass as ${mime}`);
  }
  // A ZIP/executable header dressed as an MP4 still fails on the box type.
  const zip = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]);
  assert.equal(hasValidSignature(zip, "video/mp4"), false);
  // Truncated input must not throw and must not validate.
  assert.equal(hasValidSignature(Buffer.alloc(2), "video/mp4"), false);
  assert.equal(hasValidSignature(Buffer.alloc(0), "image/png"), false);

  // --- validateUpload: extension must match the declared kind ---
  assert.deepEqual(validateUpload("clip.mp4", 2048, "video"), { ext: ".mp4", mime: "video/mp4", kind: "video" });
  assert.deepEqual(validateUpload("poster.JPG", 2048, "thumbnail"), {
    ext: ".jpg",
    mime: "image/jpeg",
    kind: "thumbnail",
  });
  // A video extension cannot be smuggled in as a thumbnail, or vice versa.
  assertHttpError(() => validateUpload("clip.mp4", 2048, "thumbnail"), 400);
  assertHttpError(() => validateUpload("poster.png", 2048, "video"), 400);
  // Unsupported containers are refused outright.
  assertHttpError(() => validateUpload("clip.mov", 2048, "video"), 400);
  assertHttpError(() => validateUpload("clip.exe", 2048, "video"), 400);
  assertHttpError(() => validateUpload("no-extension", 2048, "video"), 400);
  // Size bounds: 12 bytes is the documented floor, the caps are per kind.
  assertHttpError(() => validateUpload("clip.mp4", 11, "video"), 400);
  assertHttpError(() => validateUpload("clip.mp4", MAX_VIDEO_BYTES + 1, "video"), 400);
  assertHttpError(() => validateUpload("poster.png", MAX_IMAGE_BYTES + 1, "thumbnail"), 400);
  assert.doesNotThrow(() => validateUpload("clip.mp4", MAX_VIDEO_BYTES, "video"));
  // A non-integer size must not reach the filesystem layer.
  assertHttpError(() => validateUpload("clip.mp4", Number.NaN, "video"), 400);
  assertHttpError(() => validateUpload("clip.mp4", 1.5, "video"), 400);

  // --- formatBytes: displayed in the admin library ---
  assert.equal(formatBytes(0), "0 B");
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(1024), "1.0 KB");
  assert.equal(formatBytes(1024 ** 2), "1.0 MB");
  assert.equal(formatBytes(1024 ** 3), "1.0 GB");
  assert.equal(formatBytes(5 * 1024 ** 4), "5.0 TB");

  console.log("PASS: upload extensions, size caps, magic-byte signatures and byte formatting are enforced.");
}
main();
