import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, withErrorHandler } from "@/lib/errors";


const Schema = z.object({
  name: z
    .string({ required_error: "name is required" })
    .min(1, "must not be empty")
    .max(100, "max 100 characters"),
  email: z
    .string({ required_error: "email is required" })
    .email("must be a valid email address"),
  age: z
    .number()
    .int("must be an integer")
    .min(0, "must be >= 0")
    .max(150, "must be <= 150")
    .optional(),
  role: z.enum(["admin", "user", "guest"]).optional(),
});

async function handle(req: NextRequest) {
  // 1. Body must be valid JSON at all.
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "invalid_json", "Request body must be valid JSON.");
  }

  // 2. Body must match the schema.
  const parsed = Schema.safeParse(raw);
  if (!parsed.success) {
    throw new HttpError(400, "validation_failed", "Request body failed validation.", {
      errors: parsed.error.issues.map((i) => ({
        field: i.path.join(".") || "(root)",
        code: i.code,
        message: i.message,
      })),
    });
  }

  // 3. All good — echo the validated (and type-safe) data back.
  return NextResponse.json({
    success: true,
    message: "All fields passed validation.",
    received: parsed.data,
  });
}

export const POST = withErrorHandler(handle);
