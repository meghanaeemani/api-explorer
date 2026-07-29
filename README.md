# API Explorer

A simple, lightweight API client built to send HTTP requests and log request history locally without CORS headaches.

Built with **Next.js 15**, **TypeScript**, **SQLite**, and **Tailwind CSS**.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+

### Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Note:** A local SQLite database (`data.db`) is automatically created on first run to store your request history.

---

## 🧪 Running Tests

Tests are powered by **Vitest** and cover core database logic, error handling, and API endpoints.

```bash
# Run all tests once
npm test

# Run tests in watch mode
npm run test:watch
```

---

## 🛠️ API Endpoints

- **Proxy**: `POST http://localhost:3000/api/proxy` — Executes HTTP requests server-side to bypass CORS.
- **History**: `GET http://localhost:3000/api/history` — Returns recent proxy requests logged in SQLite.
- **Validation**: `POST http://localhost:3000/api/validate` — Validates JSON body payloads using Zod schemas.
- **Users List**: `GET http://localhost:3000/api/users` — Returns list of users (or `http://localhost:3000/api/users?crash=true` to test 500 errors).
- **User Lookup**: `GET http://localhost:3000/api/users/1` — Looks up a user by ID (or `http://localhost:3000/api/users/999` for 404s).
- **Create User**: `POST http://localhost:3000/api/users?token=demo-token-123` — Creates a new user with auth token validation.

---

## 📁 Project Structure

- `app/page.tsx` — UI with method selector, URL input, body editor, response viewer, and history sidebar.
- `app/api/` — Next.js API route handlers (`proxy`, `history`, `validate`, `users`).
- `lib/db.ts` — SQLite database connections and queries.
- `lib/errors.ts` — Centralized error handler wrapper with `x-trace-id` headers.
- `__tests__/` — Vitest test suites for database, error handling, and API routes.
