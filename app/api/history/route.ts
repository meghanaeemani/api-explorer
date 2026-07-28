import { NextResponse } from "next/server";
import { listRequests } from "@/lib/db";
import { withErrorHandler } from "@/lib/errors";


async function handle() {
  const rows = listRequests(20);
  return NextResponse.json({ items: rows });
}

export const GET = withErrorHandler(handle);
