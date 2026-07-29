import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/history/route";

describe("GET /api/history", () => {
  it("should return history list", async () => {
    const req = new NextRequest("http://localhost:3000/api/history");
    const res = await GET(req);

    expect(res.status).toBe(200);

    const data = await res.json();
    expect(Array.isArray(data.items)).toBe(true);
  });
});
