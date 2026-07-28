# API Explorer

A small HTTP client — pick a method, enter a URL, hit send, see the response. Requests are executed server-side (to avoid CORS) and stored in a local SQLite file so you can see history.

Built with Next.js, TypeScript, axios, and Zod.

## Running it

Needs Node 20+.

```
npm install
npm run dev
```

Then open http://localhost:3000. The SQLite file (`data.db`) is created on first request and is gitignored.

## APIs

The app exposes a few endpoints — the proxy for making requests, and a small users API to give you something real to test against.

| Method | Path | What it does |
|--------|------|--------------|
| POST | `/api/proxy` | Sends an HTTP request to the given URL and returns the response |
| GET | `/api/history` | Last 20 requests made through the proxy |
| POST | `/api/validate` | Validates a JSON body — returns 200 if valid, 400 with details if not |
| GET | `/api/users` | Lists users. Add `?crash=true` to force a 500 |
| GET | `/api/users/:id` | Returns one user, or 404 if not found |
| POST | `/api/users` | Creates a user. Requires `?token=demo-token-123`. Returns 400 on bad body, 409 on duplicate email |
| * | `/api/*` | Anything else returns a JSON 404 |

## Trying it out

Two users (Alice and Bob) are seeded on first run. Some URLs to paste into the explorer:

```
http://localhost:3000/api/users                            → 200
http://localhost:3000/api/users/1                          → 200 (Alice)
http://localhost:3000/api/users/999                        → 404
http://localhost:3000/api/users?crash=true                 → 500
http://localhost:3000/api/validate                         → POST a body, see validation
http://localhost:3000/api/users?token=demo-token-123       → POST to create a user
```

For `/api/validate`, try:

```json
{ "name": "Charlie", "email": "charlie@example.com", "age": 30, "role": "admin" }
```

or something bad to see the error shape:

```json
{ "email": "nope", "age": -5 }
```

## Notes

- Errors all come out with the same shape (`error`, `message`, `trace_id`) via a wrapper — nothing internal leaks to the client.
- The proxy always returns 200 to the frontend if the target was reachable. The target's status is inside the response body. Non-2xx from the proxy means the proxy itself failed.
- SQLite in a file, not in-memory — history survives restarts.
- No Docker, no auth, single user. It's a demo.

## What I'd do with more time

Tests first — the error wrapper is where I'd start. Then a headers editor in the UI so you can actually test Bearer-token auth properly. After that, SSRF protection on the proxy (it'll fetch any URL right now, which is fine on a laptop but not otherwise). Also structured logs with pino and a `/metrics` endpoint.
