import { NextResponse } from "next/server";
import { listRequests } from "@/lib/db";
import { withErrorHandler } from "@/lib/errors";

/**
 * GET /api/history
 *
 * Returns the 20 most recent proxy requests, newest first.
 * If listRequests throws (disk full, corrupted DB), the universal handler
 * catches it and returns a 500 with a trace_id.
 */
async function handle() {
  const rows = listRequests(20);
  return NextResponse.json({ items: rows });
}

export const GET = withErrorHandler(handle);
