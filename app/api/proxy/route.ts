import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import axios from "axios";
import { z } from "zod";
import { saveRequest } from "@/lib/db";
import { HttpError, withErrorHandler } from "@/lib/errors";

/**
 * POST /api/proxy
 *
 * Executes a GET or POST request against the given URL and returns the
 * response. Uses axios.get() / axios.post() directly.
 */

const ProxyInput = z.object({
  method: z.enum(["GET", "POST"]),
  url: z.string().url(),
  body: z.string().optional().nullable(),
});

// Shared axios options — same for both methods.
const axiosConfig = {
  timeout: 10_000,
  validateStatus: () => true,          // don't throw on 4xx/5xx
  responseType: "text" as const,       // get raw text back
  transformResponse: [(d: string) => d], // don't auto-parse JSON
};

async function handle(req: NextRequest) {
  const requestId = `req_${randomUUID().slice(0, 8)}`;

  // Validate.
  let input: z.infer<typeof ProxyInput>;
  try {
    input = ProxyInput.parse(await req.json());
  } catch (err) {
    throw new HttpError(
      400,
      "invalid_request",
      "Request body failed validation.",
      err instanceof z.ZodError ? { issues: err.issues } : undefined,
    );
  }

  const startedAt = Date.now();

  try {
    // The one branch that matters — pick GET or POST.
    const response =
      input.method === "GET"
        ? await axios.get(input.url, axiosConfig)
        : await axios.post(input.url, input.body ?? "", {
            ...axiosConfig,
            headers: { "content-type": "application/json" },
          });

    const timingMs = Date.now() - startedAt;
    const body = typeof response.data === "string" ? response.data : String(response.data ?? "");

    saveRequest({
      id: requestId,
      method: input.method,
      url: input.url,
      request_body: input.body ?? null,
      status_code: response.status,
      response_body: body.length > 100_000 ? body.slice(0, 100_000) : body,
      response_time_ms: timingMs,
      error: null,
      created_at: Date.now(),
    });

    return NextResponse.json({
      requestId,
      status: response.status,
      statusText: response.statusText,
      body,
      timingMs,
    });
  } catch (err) {
    // axios throws for timeout / DNS / ECONNREFUSED / TLS / bad URL.
    const timingMs = Date.now() - startedAt;
    const message =
      axios.isAxiosError(err) && err.code === "ECONNABORTED"
        ? "Request timed out after 10s"
        : err instanceof Error
          ? err.message
          : String(err);

    saveRequest({
      id: requestId,
      method: input.method,
      url: input.url,
      request_body: input.body ?? null,
      status_code: null,
      response_body: null,
      response_time_ms: timingMs,
      error: message,
      created_at: Date.now(),
    });

    throw new HttpError(502, "upstream_unreachable", message, { requestId, timingMs });
  }
}

export const POST = withErrorHandler(handle);
