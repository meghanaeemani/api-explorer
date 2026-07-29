import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST, PUT, PATCH, DELETE } from "@/app/api/[...notfound]/route";

describe("Catch-all /api/[...notfound]", () => {
  it("should return 404 JSON for unknown GET request", async () => {
    const req = new NextRequest("http://localhost:3000/api/unknown-endpoint");
    const res = await GET(req);

    expect(res.status).toBe(404);

    const data = await res.json();
    expect(data.error).toBe("not_found");
    expect(data.message).toContain("/api/unknown-endpoint");
    expect(data.details).toEqual({
      method: "GET",
      path: "/api/unknown-endpoint",
    });
  });

  it("should return 404 JSON for unknown POST, PUT, PATCH, and DELETE requests", async () => {
    const handlers = [
      { handler: POST, method: "POST" },
      { handler: PUT, method: "PUT" },
      { handler: PATCH, method: "PATCH" },
      { handler: DELETE, method: "DELETE" },
    ];

    for (const { handler, method } of handlers) {
      const req = new NextRequest("http://localhost:3000/api/random/path", { method });
      const res = await handler(req);

      expect(res.status).toBe(404);
      const data = await res.json();
      expect(data.error).toBe("not_found");
      expect(data.details.method).toBe(method);
    }
  });
});
