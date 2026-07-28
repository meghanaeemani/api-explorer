import { NextRequest } from "next/server";
import { HttpError, withErrorHandler } from "@/lib/errors";


async function handle(req: NextRequest) {
  const url = new URL(req.url);
  throw new HttpError(404, "not_found", `Resource not found: ${url.pathname}`, {
    method: req.method,
    path: url.pathname,
  });
}

export const GET = withErrorHandler(handle);
export const POST = withErrorHandler(handle);
export const PUT = withErrorHandler(handle);
export const PATCH = withErrorHandler(handle);
export const DELETE = withErrorHandler(handle);
