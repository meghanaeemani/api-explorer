import Database from "better-sqlite3";
import path from "node:path";

/**
 * Singleton SQLite connection.
 *
 * We deliberately use a file-based DB (data.db in the project root) instead of
 * an in-memory store so that request history survives dev-server restarts and
 * so a reviewer can inspect the file directly if they want.
 *
 * The file is gitignored; schema is created on first import below.
 */
const isTest = process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
const dbPath = isTest ? ":memory:" : path.join(process.cwd(), "data.db");

// Reuse the connection across hot-reloads in dev.
declare global {
  // eslint-disable-next-line no-var
  var __db: Database.Database | undefined;
}

export const db = globalThis.__db ?? new Database(dbPath);
if (process.env.NODE_ENV !== "production") globalThis.__db = db;

if (!isTest) {
  db.pragma("journal_mode = WAL");
}

db.exec(`
  CREATE TABLE IF NOT EXISTS requests (
    id                 TEXT PRIMARY KEY,
    method             TEXT NOT NULL,
    url                TEXT NOT NULL,
    request_body       TEXT,
    status_code        INTEGER,
    response_body      TEXT,
    response_time_ms   INTEGER,
    error              TEXT,
    created_at         INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_requests_created_at ON requests(created_at DESC);

  CREATE TABLE IF NOT EXISTS users (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL
  );
`);

// Seed two users on first run so GET /api/users/1 works out of the box.
const seedCount = db.prepare("SELECT COUNT(*) as n FROM users").get() as { n: number };
if (seedCount.n === 0) {
  db.prepare("INSERT INTO users (id, name, email, created_at) VALUES (?, ?, ?, ?)").run(
    "1",
    "Alice",
    "alice@example.com",
    Date.now(),
  );
  db.prepare("INSERT INTO users (id, name, email, created_at) VALUES (?, ?, ?, ?)").run(
    "2",
    "Bob",
    "bob@example.com",
    Date.now(),
  );
}

// ---- Types ----

export type RequestRow = {
  id: string;
  method: string;
  url: string;
  request_body: string | null;
  status_code: number | null;
  response_body: string | null;
  response_time_ms: number | null;
  error: string | null;
  created_at: number;
};

// ---- Prepared statements ----

const insertStmt = db.prepare<RequestRow>(`
  INSERT INTO requests
    (id, method, url, request_body, status_code, response_body, response_time_ms, error, created_at)
  VALUES
    (@id, @method, @url, @request_body, @status_code, @response_body, @response_time_ms, @error, @created_at)
`);

const listStmt = db.prepare(`
  SELECT id, method, url, status_code, response_time_ms, error, created_at
  FROM requests
  ORDER BY created_at DESC
  LIMIT ?
`);

// ---- Public API ----

export function saveRequest(row: RequestRow): void {
  insertStmt.run(row);
}

export function listRequests(limit = 20) {
  return listStmt.all(limit);
}

// ---- Users ----

export type User = {
  id: string;
  name: string;
  email: string;
  created_at: number;
};

const getUserStmt = db.prepare("SELECT * FROM users WHERE id = ?");
const listUsersStmt = db.prepare("SELECT * FROM users ORDER BY created_at ASC");
const getUserByEmailStmt = db.prepare("SELECT * FROM users WHERE email = ?");
const insertUserStmt = db.prepare(
  "INSERT INTO users (id, name, email, created_at) VALUES (@id, @name, @email, @created_at)",
);

export function getUser(id: string): User | undefined {
  return getUserStmt.get(id) as User | undefined;
}

export function getUserByEmail(email: string): User | undefined {
  return getUserByEmailStmt.get(email) as User | undefined;
}

export function listUsers(): User[] {
  return listUsersStmt.all() as User[];
}

export function createUser(user: User): void {
  insertUserStmt.run(user);
}
