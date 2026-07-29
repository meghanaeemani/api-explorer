import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/validate/route";

describe("POST /api/validate", () => {
  it("should validate and echo valid payload", async () => {
    const req = new NextRequest("http://localhost:3000/api/validate", {
      method: "POST",
      body: JSON.stringify({
        name: "Charlie",
        email: "charlie@example.com",
        age: 30,
        role: "admin",
      }),
      headers: { "content-type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.received).toEqual({
      name: "Charlie",
      email: "charlie@example.com",
      age: 30,
      role: "admin",
    });
  });

  it("should return 400 invalid_json if request body is not valid JSON", async () => {
    const req = new NextRequest("http://localhost:3000/api/validate", {
      method: "POST",
      body: "{ bad json }",
      headers: { "content-type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(400);

    const data = await res.json();
    expect(data.error).toBe("invalid_json");
    expect(data.message).toBe("Request body must be valid JSON.");
  });

  it("should return 400 validation_failed with field details for schema errors", async () => {
    const req = new NextRequest("http://localhost:3000/api/validate", {
      method: "POST",
      body: JSON.stringify({
        email: "invalid-email-format",
        age: -5,
        role: "superadmin",
      }),
      headers: { "content-type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(400);

    const data = await res.json();
    expect(data.error).toBe("validation_failed");
    expect(data.details?.errors).toBeDefined();

    const fields = data.details.errors.map((e: { field: string }) => e.field);
    expect(fields).toContain("name");
    expect(fields).toContain("email");
    expect(fields).toContain("age");
    expect(fields).toContain("role");
  });
});
