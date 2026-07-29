import { NextRequest } from "next/server";
import { HttpError, withErrorHandler } from "@/lib/errors";

/**
 * Catch-all API route.
 *
 * Any request to /api/* that doesn't match a real route lands here. We throw
 * a 404 HttpError so the universal error handler renders it as a proper JSON
 * response instead of Next.js's default HTML 404 page. This means an API
 * consumer always gets JSON back, never a surprise <html> payload.
 *
 * Registered for all common methods so behavior is consistent.
 */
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
