import { describe, expect, it } from "vitest";
import {
  saveRequest,
  listRequests,
  getUser,
  getUserByEmail,
  listUsers,
  createUser,
  RequestRow,
} from "@/lib/db";

describe("lib/db.ts", () => {
  describe("Users database operations", () => {
    it("should retrieve seeded users", () => {
      const users = listUsers();
      expect(users.length).toBeGreaterThanOrEqual(2);

      const alice = getUser("1");
      expect(alice).toBeDefined();
      expect(alice?.name).toBe("Alice");
      expect(alice?.email).toBe("alice@example.com");

      const bob = getUserByEmail("bob@example.com");
      expect(bob).toBeDefined();
      expect(bob?.id).toBe("2");
      expect(bob?.name).toBe("Bob");
    });

    it("should return undefined for non-existent user or email", () => {
      expect(getUser("non-existent-id")).toBeUndefined();
      expect(getUserByEmail("nonexistent@example.com")).toBeUndefined();
    });

    it("should create a new user and allow retrieval", () => {
      const testEmail = `test_${Date.now()}@example.com`;
      const newUser = {
        id: `test_id_${Date.now()}`,
        name: "Test User",
        email: testEmail,
        created_at: Date.now(),
      };

      createUser(newUser);

      const fetchedUser = getUser(newUser.id);
      expect(fetchedUser).toEqual(newUser);

      const fetchedByEmail = getUserByEmail(testEmail);
      expect(fetchedByEmail).toEqual(newUser);
    });
  });

  describe("Requests database operations", () => {
    it("should save and retrieve requests ordered by created_at DESC", () => {
      const reqId1 = `req_test_1_${Date.now()}`;
      const reqId2 = `req_test_2_${Date.now()}`;
      const now = Date.now();

      const row1: RequestRow = {
        id: reqId1,
        method: "GET",
        url: "http://example.com/1",
        request_body: null,
        status_code: 200,
        response_body: "OK 1",
        response_time_ms: 50,
        error: null,
        created_at: now,
      };

      const row2: RequestRow = {
        id: reqId2,
        method: "POST",
        url: "http://example.com/2",
        request_body: "{\"key\": \"val\"}",
        status_code: 201,
        response_body: "Created",
        response_time_ms: 120,
        error: null,
        created_at: now + 100,
      };

      saveRequest(row1);
      saveRequest(row2);

      const recentRequests = listRequests(20);
      expect(recentRequests.length).toBeGreaterThanOrEqual(2);

      // Top request should be req2 because created_at is higher
      const firstMatchIndex = recentRequests.findIndex((r) => r.id === reqId2);
      const secondMatchIndex = recentRequests.findIndex((r) => r.id === reqId1);

      expect(firstMatchIndex).toBeGreaterThan(-1);
      expect(secondMatchIndex).toBeGreaterThan(-1);
      expect(firstMatchIndex).toBeLessThan(secondMatchIndex);
    });
  });
});
