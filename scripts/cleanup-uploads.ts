import "dotenv/config";
import { del as deleteBlob, list } from "@vercel/blob";
import { and, eq, lt, sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import { authAttempts, mediaAssets, muxUploads, muxWebhookReceipts, pageViews, videoEvents } from "../src/db/schema";
import { removeAssetFile, removeStoredAsset } from "../src/lib/storage";

const ageHours = Math.max(1, Number(process.env.UPLOAD_CLEANUP_AGE_HOURS || 24));
const cutoff = new Date(Date.now() - ageHours * 60 * 60 * 1000);

async function removeOrphanedBlobs() {
  if (process.env.STORAGE_PROVIDER !== "vercel_blob" || !process.env.BLOB_READ_WRITE_TOKEN) return 0;
  const knownRows = await db
    .select({ storageKey: mediaAssets.storageKey })
    .from(mediaAssets)
    .where(eq(mediaAssets.storageProvider, "vercel_blob"));
  const known = new Set(knownRows.map((row) => row.storageKey));
  const orphaned: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: "veltrio/", limit: 1000, ...(cursor ? { cursor } : {}) });
    orphaned.push(
      ...page.blobs.filter((blob) => blob.uploadedAt < cutoff && !known.has(blob.url)).map((blob) => blob.url),
    );
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  let removed = 0;
  for (const url of orphaned) {
    // Finalization uses the same lock. Recheck references after listing so a
    // newly finalized object is never removed from a stale snapshot.
    const deleted = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(6577201)`);
      const [referenced] = await tx
        .select({ id: mediaAssets.id })
        .from(mediaAssets)
        .where(eq(mediaAssets.storageKey, url))
        .limit(1);
      if (referenced) return false;
      await deleteBlob(url);
      return true;
    });
    if (deleted) removed++;
  }
  return removed;
}

// Abandoned streaming sessions: a waiting upload older than the cleanup window
// is marked cancelled so a late client upload cannot create an unattached
// (billable) Mux asset. Finished-but-unattached assets are kept for review.
async function reconcileMuxUploads() {
  if (!process.env.MUX_TOKEN_ID || !process.env.MUX_TOKEN_SECRET || process.env.MUX_ENABLED === "false") return 0;
  const { muxUploadView, syncMuxUpload } = await import("../src/lib/mux-stream");
  const stale = await db
    .select()
    .from(muxUploads)
    .where(and(eq(muxUploads.status, "waiting"), lt(muxUploads.createdAt, cutoff)));
  let cancelled = 0;
  for (const row of stale) {
    const synced = await syncMuxUpload(row).catch(() => row);
    if (synced.status === "waiting" || synced.status === "created") {
      await db.update(muxUploads).set({ status: "cancelled", updatedAt: new Date() }).where(eq(muxUploads.id, row.id));
      cancelled++;
    } else if (synced.status === "ready" && !synced.videoId) {
      console.log("Mux upload ready but not attached to a video:", muxUploadView(synced).id);
    }
  }
  return cancelled;
}

// Webhook receipts exist to prove the endpoint works, so only recent ones are
// useful. Prune anything older than the cleanup window to keep the table tiny.
async function pruneWebhookReceipts() {
  const [row] = await db
    .delete(muxWebhookReceipts)
    .where(lt(muxWebhookReceipts.receivedAt, cutoff))
    .returning({ id: muxWebhookReceipts.id });
  return row ? 1 : 0;
}

// Expired rate-limit buckets used to be deleted on every public request, which
// meant a global write per form submission. Prune them here instead.
async function pruneAuthAttempts() {
  const rows = await db
    .delete(authAttempts)
    .where(lt(authAttempts.expiresAt, new Date()))
    .returning({ id: authAttempts.id });
  return rows.length;
}

// First-party analytics are append-only. Keep a bounded window so the admin
// aggregates stay cheap as the catalog and audience grow.
async function pruneAnalytics() {
  const days = Math.max(7, Number(process.env.ANALYTICS_RETENTION_DAYS || 90));
  const analyticsCutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const events = await db
    .delete(videoEvents)
    .where(lt(videoEvents.createdAt, analyticsCutoff))
    .returning({ id: videoEvents.id });
  const views = await db
    .delete(pageViews)
    .where(lt(pageViews.createdAt, analyticsCutoff))
    .returning({ id: pageViews.id });
  return events.length + views.length;
}

async function main() {
  const stale = await db
    .select()
    .from(mediaAssets)
    .where(and(eq(mediaAssets.status, "uploading"), lt(mediaAssets.createdAt, cutoff)));
  for (const asset of stale) {
    await removeAssetFile(`${asset.id}.part`).catch(() => {});
    if (asset.storageProvider !== "vercel_blob") await removeStoredAsset(asset).catch(() => {});
    await db.delete(mediaAssets).where(eq(mediaAssets.id, asset.id));
  }
  const orphanedBlobs = await removeOrphanedBlobs();
  const cancelledMux = await reconcileMuxUploads();
  const prunedReceipts = await pruneWebhookReceipts();
  const prunedAttempts = await pruneAuthAttempts();
  const prunedAnalytics = await pruneAnalytics();
  console.log(
    `Removed ${stale.length} abandoned upload${stale.length === 1 ? "" : "s"}, ${orphanedBlobs} orphaned blob${orphanedBlobs === 1 ? "" : "s"}, cancelled ${cancelledMux} stale streaming session${cancelledMux === 1 ? "" : "s"}, pruned ${prunedAttempts} expired rate-limit bucket${prunedAttempts === 1 ? "" : "s"} and ${prunedAnalytics} aged analytics row${prunedAnalytics === 1 ? "" : "s"}.${prunedReceipts ? " Pruned old webhook receipts." : ""}`,
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Upload cleanup failed.");
    process.exitCode = 1;
  })
  .finally(() => pool.end());
