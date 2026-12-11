// The Rendermate REST API, called from the server with the booth's key. The browser never sees the
// key: it records with an upload token the server makes (app/api/upload-token).
// API reference: https://rendermate.com/docs/api/overview

const API_URL = (process.env.RENDERMATE_API_URL ?? "https://api.rendermate.com").replace(/\/$/, "");

export class RendermateError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function rendermate<T>(path: string, init: {method?: string; body?: unknown} = {}): Promise<T> {
  const key = process.env.RENDERMATE_API_KEY;
  if (!key) throw new Error("Set RENDERMATE_API_KEY to a key of the workspace the booth records into (see .env.example).");
  const response = await fetch(`${API_URL}${path}`, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers: {authorization: `Bearer ${key}`, "content-type": "application/json"},
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new RendermateError(response.status, data?.error?.code ?? "unknown", data?.error?.message ?? text);
  }
  return data as T;
}

/** A workspace path in a URL: each folder name encoded, the slashes kept. */
export function filePath(path: string) {
  return `/v1/files/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export type Export = {
  id: string;
  file_id: string;
  status: "queued" | "running" | "succeeded" | "failed" | "cancelled";
  download_url: string | null;
  error: string | null;
};
