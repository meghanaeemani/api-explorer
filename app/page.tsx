"use client";

import axios from "axios";
import { useEffect, useState } from "react";

type HttpMethod = "GET" | "POST";

type ProxyResponse = {
  requestId: string;
  status?: number;
  statusText?: string;
  body?: string;
  timingMs: number;
  error?: string;
};

type HistoryItem = {
  id: string;
  method: string;
  url: string;
  status_code: number | null;
  response_time_ms: number | null;
  error: string | null;
  created_at: number;
};

const METHODS: HttpMethod[] = ["GET", "POST"];

export default function Home() {
  const [method, setMethod] = useState<HttpMethod>("GET");
  const [url, setUrl] = useState("http://localhost:3000/api/mock/200");
  const [body, setBody] = useState("");
  const [response, setResponse] = useState<ProxyResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const methodSupportsBody = method === "POST";

  async function loadHistory() {
    try {
      const { data } = await axios.get("/api/history");
      setHistory(data.items ?? []);
    } catch (err) {
      console.error("failed to load history", err);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function send() {
    setLoading(true);
    setResponse(null);
    try {
      const { data } = await axios.post<ProxyResponse>("/api/proxy", {
        method,
        url,
        body: methodSupportsBody && body.trim() ? body : null,
      });
      setResponse(data);
      loadHistory();
    } catch (err) {
      // axios throws on 4xx/5xx by default — read the error payload if present.
      if (axios.isAxiosError(err) && err.response) {
        setResponse({
          requestId: err.response.data?.trace_id ?? "local",
          timingMs: err.response.data?.details?.timingMs ?? 0,
          error: err.response.data?.message ?? err.message,
        });
      } else {
        setResponse({
          requestId: "local",
          timingMs: 0,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    } finally {
      setLoading(false);
    }
  }

  function loadFromHistory(item: HistoryItem) {
    setMethod(item.method as HttpMethod);
    setUrl(item.url);
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">API Explorer</h1>
      <p className="mt-1 text-sm text-neutral-500">
        A minimal HTTP client. Requests execute server-side to avoid CORS.
      </p>

      {/* Request bar */}
      <div className="mt-6 flex gap-2">
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value as HttpMethod)}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-neutral-400"
          aria-label="HTTP method"
        >
          {METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://api.example.com/..."
          className="flex-1 rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-neutral-400"
          aria-label="Request URL"
        />

        <button
          onClick={send}
          disabled={loading || !url}
          className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Sending…" : "Send"}
        </button>
      </div>

      {/* Body (POST/PUT/PATCH only) */}
      {methodSupportsBody && (
        <div className="mt-4">
          <label className="text-xs font-medium text-neutral-600">Request body (JSON)</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder='{"hello": "world"}'
            rows={5}
            className="mt-1 w-full rounded border border-neutral-300 bg-white p-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-neutral-400"
          />
        </div>
      )}

      {/* Response */}
      <section className="mt-8">
        <h2 className="text-sm font-medium text-neutral-600">Response</h2>
        <div className="mt-2 rounded border border-neutral-200 bg-white p-4">
          {!response && (
            <p className="text-sm text-neutral-400">No request sent yet.</p>
          )}

          {response?.error && (
            <div className="text-sm text-red-600">
              <span className="font-medium">Error:</span> {response.error}
            </div>
          )}

          {response && !response.error && (
            <>
              <div className="flex items-center gap-3 text-sm">
                <StatusPill status={response.status ?? 0} />
                <span className="text-neutral-500">{response.statusText}</span>
                <span className="ml-auto font-mono text-xs text-neutral-500">
                  {response.timingMs}ms · {response.requestId}
                </span>
              </div>
              <pre className="mt-3 max-h-96 overflow-auto rounded bg-neutral-50 p-3 text-xs font-mono text-neutral-800">
                {formatBody(response.body ?? "")}
              </pre>
            </>
          )}
        </div>
      </section>

      {/* History */}
      <section className="mt-8">
        <h2 className="text-sm font-medium text-neutral-600">History</h2>
        <div className="mt-2 divide-y divide-neutral-200 rounded border border-neutral-200 bg-white">
          {history.length === 0 && (
            <p className="p-4 text-sm text-neutral-400">No history yet.</p>
          )}
          {history.map((item) => (
            <button
              key={item.id}
              onClick={() => loadFromHistory(item)}
              className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-neutral-50"
            >
              <span className="w-14 font-mono text-xs font-medium text-neutral-600">
                {item.method}
              </span>
              <span className="flex-1 truncate font-mono text-xs text-neutral-800">
                {item.url}
              </span>
              {item.status_code ? (
                <StatusPill status={item.status_code} small />
              ) : (
                <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">err</span>
              )}
              <span className="w-14 text-right font-mono text-xs text-neutral-400">
                {item.response_time_ms ?? "—"}ms
              </span>
            </button>
          ))}
        </div>
      </section>

      <footer className="mt-10 text-xs text-neutral-400 space-y-3">
        <div>
          <p className="font-medium text-neutral-500">Every status below is produced by real logic — auth check, validation, DB lookup, or thrown error.</p>
          <ul className="mt-2 space-y-0.5 font-mono">
            <li>GET  /api/users                             → 200 (list from DB)</li>
            <li>GET  /api/users/1                           → 200 (real DB row)</li>
            <li>GET  /api/users/999                         → 404 (real DB miss)</li>
            <li>GET  /api/users?crash=true                  → 500 (real thrown error)</li>
            <li>POST /api/validate                          → 400 or 200 (pure Zod validation)</li>
            <li>POST /api/users                             → 403 (no token)</li>
            <li>POST /api/users?token=demo-token-123        → 400 / 409 / 201</li>
            <li>GET  /api/anything-else                     → 404 (catch-all)</li>
          </ul>
        </div>
        <div>
          <p className="font-medium text-neutral-500">POST /api/validate — try these bodies:</p>
          <p className="mt-1">Valid → 200:</p>
          <pre className="font-mono">{`{"name":"Charlie","email":"charlie@example.com","age":30,"role":"admin"}`}</pre>
          <p className="mt-1">Invalid → 400 with field-level errors:</p>
          <pre className="font-mono">{`{"email":"not-an-email","age":-5,"role":"superuser"}`}</pre>
        </div>
      </footer>
    </main>
  );
}

function StatusPill({ status, small }: { status: number; small?: boolean }) {
  const color =
    status >= 500
      ? "bg-red-100 text-red-700"
      : status >= 400
        ? "bg-amber-100 text-amber-800"
        : status >= 300
          ? "bg-blue-100 text-blue-700"
          : status >= 200
            ? "bg-emerald-100 text-emerald-700"
            : "bg-neutral-100 text-neutral-600";
  return (
    <span
      className={`inline-flex items-center rounded px-2 font-mono font-medium ${color} ${
        small ? "py-0.5 text-xs" : "py-1 text-sm"
      }`}
    >
      {status || "—"}
    </span>
  );
}

function formatBody(raw: string): string {
  if (!raw) return "(empty body)";
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}
