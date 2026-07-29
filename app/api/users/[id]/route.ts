import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/db";
import { HttpError, withErrorHandler } from "@/lib/errors";

/**
 * GET /api/users/:id
 *
 * Real DB lookup. If the row doesn't exist, we throw 404 — not because we
 * decided the demo needs a 404, but because the user genuinely isn't there.
 */
async function handle(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = getUser(id);

  if (!user) {
    throw new HttpError(404, "not_found", `User with id "${id}" does not exist.`, { id });
  }

  return NextResponse.json(user);
}

export const GET = withErrorHandler(handle);
