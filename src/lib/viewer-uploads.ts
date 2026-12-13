import { HttpError } from "@/lib/http";

// VELTRIO is a streaming catalog. Viewers may sign in to save history.
// Only the admin studio can add, publish, or manage media.
//
// These routes are retired endpoints, not an authorization failure, so they
// answer 410 Gone consistently. All viewer-upload and creator-upload handlers
// funnel through this one helper so a client sees the same shape everywhere.
export function rejectViewerUpload(): never {
  throw new HttpError(410, "Viewer uploads are closed. Titles are added from the publisher studio.");
}
