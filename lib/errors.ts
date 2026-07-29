import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

/**
 * HttpError is the one exception type route handlers should throw when they
 * want to return a specific status to the client. Anything else that leaks
 * out of a handler is treated as an unhandled server error and turned into
 * a 500 by the wrapper below.
 */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

type Handler<A extends unknown[]> = (...args: A) => Promise<Response>;

/**
 * withErrorHandler wraps a route handler so that:
 *   - Every request gets a trace_id, returned in the `x-trace-id` response
 *     header and in any error body.
 *   - Thrown HttpError instances are serialized to their intended status +
 *     shape ({ error, message, details, trace_id }).
 *   - Anything else thrown (bugs, DB failures, third-party crashes) is
 *     serialized as a generic 500 that does NOT leak internal details to the
 *     caller — the full error goes to the server log with the trace_id so an
 *     operator can correlate.
 *
 * This is the "universal exception handler." Route handlers can now just
 * throw and be sure something sane comes back.
 */
export function withErrorHandler<A extends unknown[]>(handler: Handler<A>): Handler<A> {
  return async (...args: A): Promise<Response> => {
    const traceId = randomUUID().replace(/-/g, "").slice(0, 16);

    try {
      const response = await handler(...args);
      // Stamp every successful response with the trace ID too, so clients
      // can always correlate to a server log line.
      response.headers.set("x-trace-id", traceId);
      return response;
    } catch (err) {
      if (err instanceof HttpError) {
        console.warn(
          `[${traceId}] HttpError ${err.status} ${err.code}: ${err.message}`,
        );
        return NextResponse.json(
          {
            error: err.code,
            message: err.message,
            ...(err.details !== undefined ? { details: err.details } : {}),
            trace_id: traceId,
          },
          {
            status: err.status,
            headers: { "x-trace-id": traceId },
          },
        );
      }

      // Unknown error. Log the full thing server-side, return a generic
      // 500 to the client with just the trace_id.
      console.error(`[${traceId}] Unhandled exception:`, err);
      return NextResponse.json(
        {
          error: "internal_server_error",
          message: "An unexpected error occurred. Please try again later.",
          trace_id: traceId,
          timestamp: new Date().toISOString(),
        },
        {
          status: 500,
          headers: {
            "x-trace-id": traceId,
            "retry-after": "30",
          },
        },
      );
    }
  };
}
