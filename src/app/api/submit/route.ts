import { NextResponse } from "next/server";
import { apiError } from "@/lib/http";
import { rejectViewerUpload } from "@/lib/viewer-uploads";

// Retired: viewers submit nothing. Kept as an explicit tombstone so an old
// bookmark or a stale client gets the same 410 as every other creator route.
export async function POST() {
  try {
    rejectViewerUpload();
  } catch (error) {
    return apiError(error);
  }
}
