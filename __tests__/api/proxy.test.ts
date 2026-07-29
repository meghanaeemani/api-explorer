import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import axios from "axios";
import { POST } from "@/app/api/proxy/route";
import { listRequests } from "@/lib/db";

vi.mock("axios");

describe("POST /api/proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return 400 invalid_request for invalid payload", async () => {
    const req = new NextRequest("http://localhost:3000/api/proxy", {
      method: "POST",
      body: JSON.stringify({ method: "INVALID_METHOD", url: "not-a-url" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);

    const data = await res.json();
    expect(data.error).toBe("invalid_request");
  });

  it("should proxy GET request successfully and log to database", async () => {
    const mockResponse = {
      status: 200,
      statusText: "OK",
      data: '{"hello":"world"}',
    };
    vi.mocked(axios.get).mockResolvedValue(mockResponse);

    const targetUrl = "https://api.example.com/data";
    const req = new NextRequest("http://localhost:3000/api/proxy", {
      method: "POST",
      body: JSON.stringify({ method: "GET", url: targetUrl }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.requestId).toBeDefined();
    expect(data.status).toBe(200);
    expect(data.statusText).toBe("OK");
    expect(data.body).toBe('{"hello":"world"}');
    expect(data.timingMs).toBeGreaterThanOrEqual(0);

    expect(axios.get).toHaveBeenCalledWith(targetUrl, expect.any(Object));

    // Verify DB log
    const history = listRequests(5);
    const saved = history.find((h) => h.id === data.requestId);
    expect(saved).toBeDefined();
    expect(saved?.url).toBe(targetUrl);
    expect(saved?.status_code).toBe(200);
  });

  it("should proxy POST request successfully", async () => {
    const mockResponse = {
      status: 201,
      statusText: "Created",
      data: '{"id":1}',
    };
    vi.mocked(axios.post).mockResolvedValue(mockResponse);

    const targetUrl = "https://api.example.com/items";
    const reqBody = '{"name":"item"}';
    const req = new NextRequest("http://localhost:3000/api/proxy", {
      method: "POST",
      body: JSON.stringify({ method: "POST", url: targetUrl, body: reqBody }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.status).toBe(201);
    expect(data.body).toBe('{"id":1}');

    expect(axios.post).toHaveBeenCalledWith(
      targetUrl,
      reqBody,
      expect.objectContaining({
        headers: { "content-type": "application/json" },
      })
    );
  });

  it("should handle network failure and return 502 upstream_unreachable", async () => {
    const axiosError = new Error("connect ECONNREFUSED 127.0.0.1:9999");
    vi.mocked(axios.get).mockRejectedValue(axiosError);

    const targetUrl = "http://127.0.0.1:9999/unreachable";
    const req = new NextRequest("http://localhost:3000/api/proxy", {
      method: "POST",
      body: JSON.stringify({ method: "GET", url: targetUrl }),
    });

    const res = await POST(req);
    expect(res.status).toBe(502);

    const data = await res.json();
    expect(data.error).toBe("upstream_unreachable");
    expect(data.message).toBe("connect ECONNREFUSED 127.0.0.1:9999");

    // Verify DB log captured error
    const history = listRequests(5);
    const saved = history.find((h) => h.id === data.details?.requestId);
    expect(saved).toBeDefined();
    expect(saved?.error).toBe("connect ECONNREFUSED 127.0.0.1:9999");
  });
});
