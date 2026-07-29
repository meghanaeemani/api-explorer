import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createUser, getUserByEmail, listUsers } from "@/lib/db";
import { HttpError, withErrorHandler } from "@/lib/errors";

/**
 * A tiny real resource API. Every status code below is produced by an actual
 * code path (auth check, input validation, DB write), not a hardcoded response.
 *
 *   GET  /api/users          → 200 list, 500 if ?crash=true
 *   POST /api/users          → 201 create, 400 bad body, 403 bad auth, 409 dup email
 */

// In real life this would be a JWT / session. Hardcoded here so the demo works
// with one known value. Passed as ?token=... so it's testable from a plain URL
// (no need for a custom Authorization header).
const VALID_TOKEN = "demo-token-123";

function requireAuth(req: NextRequest) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) {
    throw new HttpError(
      403,
      "forbidden",
      "Missing token. Add `?token=<value>` to the URL.",
    );
  }
  if (token !== VALID_TOKEN) {
    throw new HttpError(403, "forbidden", "Invalid token.", {
      hint: `Try ?token=${VALID_TOKEN}`,
    });
  }
}

const CreateUserInput = z.object({
  name: z.string().min(1, "must not be empty").max(100, "max 100 chars"),
  email: z.string().email("must be a valid email address"),
});

// --------------------------------------------------------------------------
// GET /api/users
// --------------------------------------------------------------------------
async function handleGet(req: NextRequest) {
  const url = new URL(req.url);

  // Real crash path — throw a genuine error and let the universal handler
  // convert it to a 500. This isn't a fake status; it's an actual thrown
  // exception coming out of application code.
  if (url.searchParams.get("crash") === "true") {
    // Simulate a real dependency failure — the kind of error you'd get from
    // a downstream service being unreachable.
    const config = null as { host: string } | null;
    // @ts-expect-error — deliberately triggering a real runtime error.
    return NextResponse.json({ host: config.host });
  }

  const users = listUsers();
  return NextResponse.json({ items: users, count: users.length });
}

// --------------------------------------------------------------------------
// POST /api/users
// --------------------------------------------------------------------------
async function handlePost(req: NextRequest) {
  // 1. Real auth check — throws 403 if missing/invalid.
  requireAuth(req);

  // 2. Real input validation — throws 400 with field-level errors.
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "invalid_json", "Request body must be valid JSON.");
  }

  const parsed = CreateUserInput.safeParse(raw);
  if (!parsed.success) {
    throw new HttpError(400, "validation_failed", "Request body failed validation.", {
      errors: parsed.error.issues.map((i) => ({
        field: i.path.join(".") || "(root)",
        code: i.code,
        message: i.message,
      })),
    });
  }

  // 3. Real uniqueness check — throws 409 if a user with this email exists.
  if (getUserByEmail(parsed.data.email)) {
    throw new HttpError(409, "conflict", `A user with email ${parsed.data.email} already exists.`);
  }

  // 4. Real insert.
  const user = {
    id: randomUUID(),
    name: parsed.data.name,
    email: parsed.data.email,
    created_at: Date.now(),
  };
  createUser(user);

  return NextResponse.json(user, { status: 201 });
}

export const GET = withErrorHandler(handleGet);
export const POST = withErrorHandler(handlePost);
