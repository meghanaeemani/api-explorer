import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as getUsers, POST as createUser } from "@/app/api/users/route";
import { GET as getUserById } from "@/app/api/users/[id]/route";

describe("Users API", () => {
  describe("GET /api/users", () => {
    it("should list users", async () => {
      const req = new NextRequest("http://localhost:3000/api/users");
      const res = await getUsers(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(Array.isArray(data.items)).toBe(true);
      expect(data.count).toBe(data.items.length);
    });

    it("should return 500 when ?crash=true is passed", async () => {
      const req = new NextRequest("http://localhost:3000/api/users?crash=true");
      const res = await getUsers(req);
      expect(res.status).toBe(500);

      const data = await res.json();
      expect(data.error).toBe("internal_server_error");
      expect(data.trace_id).toBeDefined();
    });
  });

  describe("GET /api/users/:id", () => {
    it("should return user by ID if found", async () => {
      const req = new NextRequest("http://localhost:3000/api/users/1");
      const res = await getUserById(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.id).toBe("1");
      expect(data.name).toBe("Alice");
    });

    it("should return 404 if user is not found", async () => {
      const req = new NextRequest("http://localhost:3000/api/users/non-existent-user-id");
      const res = await getUserById(req, { params: Promise.resolve({ id: "non-existent-user-id" }) });
      expect(res.status).toBe(404);

      const data = await res.json();
      expect(data.error).toBe("not_found");
    });
  });

  describe("POST /api/users", () => {
    it("should return 403 if token parameter is missing", async () => {
      const req = new NextRequest("http://localhost:3000/api/users", {
        method: "POST",
        body: JSON.stringify({ name: "User", email: "user@example.com" }),
      });

      const res = await createUser(req);
      expect(res.status).toBe(403);

      const data = await res.json();
      expect(data.error).toBe("forbidden");
    });

    it("should return 403 if token is invalid", async () => {
      const req = new NextRequest("http://localhost:3000/api/users?token=invalid-token", {
        method: "POST",
        body: JSON.stringify({ name: "User", email: "user@example.com" }),
      });

      const res = await createUser(req);
      expect(res.status).toBe(403);

      const data = await res.json();
      expect(data.error).toBe("forbidden");
      expect(data.message).toBe("Invalid token.");
    });

    it("should return 400 for invalid JSON body", async () => {
      const req = new NextRequest("http://localhost:3000/api/users?token=demo-token-123", {
        method: "POST",
        body: "bad-json",
      });

      const res = await createUser(req);
      expect(res.status).toBe(400);

      const data = await res.json();
      expect(data.error).toBe("invalid_json");
    });

    it("should return 400 for schema validation error", async () => {
      const req = new NextRequest("http://localhost:3000/api/users?token=demo-token-123", {
        method: "POST",
        body: JSON.stringify({ name: "", email: "not-an-email" }),
      });

      const res = await createUser(req);
      expect(res.status).toBe(400);

      const data = await res.json();
      expect(data.error).toBe("validation_failed");
    });

    it("should return 409 if creating user with existing email", async () => {
      const req = new NextRequest("http://localhost:3000/api/users?token=demo-token-123", {
        method: "POST",
        body: JSON.stringify({ name: "Alice Duplicate", email: "alice@example.com" }),
      });

      const res = await createUser(req);
      expect(res.status).toBe(409);

      const data = await res.json();
      expect(data.error).toBe("conflict");
    });

    it("should create user and return 201 with created user data", async () => {
      const email = `newuser_${Date.now()}@example.com`;
      const req = new NextRequest("http://localhost:3000/api/users?token=demo-token-123", {
        method: "POST",
        body: JSON.stringify({ name: "New User", email }),
      });

      const res = await createUser(req);
      expect(res.status).toBe(201);

      const data = await res.json();
      expect(data.name).toBe("New User");
      expect(data.email).toBe(email);
      expect(data.id).toBeDefined();
    });
  });
});
