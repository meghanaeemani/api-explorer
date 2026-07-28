import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/db";
import { HttpError, withErrorHandler } from "@/lib/errors";


async function handle(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = getUser(id);

  if (!user) {
    throw new HttpError(404, "not_found", `User with id "${id}" does not exist.`, { id });
  }

  return NextResponse.json(user);
}

export const GET = withErrorHandler(handle);
