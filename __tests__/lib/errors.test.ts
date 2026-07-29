import { describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";
import { HttpError, withErrorHandler } from "@/lib/errors";

describe("HttpError", () => {
  it("should initialize with status, code, message, and details", () => {
    const details = { field: "email", reason: "invalid" };
    const error = new HttpError(400, "invalid_email", "Email format is invalid", details);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("HttpError");
    expect(error.status).toBe(400);
    expect(error.code).toBe("invalid_email");
    expect(error.message).toBe("Email format is invalid");
    expect(error.details).toEqual(details);
  });
});

describe("withErrorHandler", () => {
  it("should return successful handler response with x-trace-id header", async () => {
    const handler = vi.fn().mockResolvedValue(
      NextResponse.json({ ok: true }, { status: 200 })
    );

    const wrapped = withErrorHandler(handler);
    const response = await wrapped();

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({ ok: true });
    expect(response.headers.get("x-trace-id")).toBeDefined();
    expect(response.headers.get("x-trace-id")).toHaveLength(16);
  });

  it("should handle thrown HttpError and format JSON response correctly", async () => {
    const handler = vi.fn().mockImplementation(async () => {
      throw new HttpError(404, "not_found", "User not found", { id: "123" });
    });

    const wrapped = withErrorHandler(handler);
    const response = await wrapped();

    expect(response.status).toBe(404);
    expect(response.headers.get("x-trace-id")).toBeDefined();

    const body = await response.json();
    expect(body.error).toBe("not_found");
    expect(body.message).toBe("User not found");
    expect(body.details).toEqual({ id: "123" });
    expect(body.trace_id).toBe(response.headers.get("x-trace-id"));
  });

  it("should handle unexpected errors with a generic 500 error response", async () => {
    const handler = vi.fn().mockImplementation(async () => {
      throw new Error("Database connection lost");
    });

    const wrapped = withErrorHandler(handler);
    const response = await wrapped();

    expect(response.status).toBe(500);
    expect(response.headers.get("x-trace-id")).toBeDefined();
    expect(response.headers.get("retry-after")).toBe("30");

    const body = await response.json();
    expect(body.error).toBe("internal_server_error");
    expect(body.message).toBe("An unexpected error occurred. Please try again later.");
    expect(body.trace_id).toBe(response.headers.get("x-trace-id"));
    expect(body.timestamp).toBeDefined();
  });
});
