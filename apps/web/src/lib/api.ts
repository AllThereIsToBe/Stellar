/**
 * HTTP API client for the Stellar server.
 * All requests go through this module for consistent error handling and auth.
 */

const BASE_URL = "/api";

let authToken: string | null = null;

/** Set the auth token for subsequent requests */
export function setAuthToken(token: string | null): void {
  authToken = token;
}

/** Get the current auth token */
export function getAuthToken(): string | null {
  return authToken;
}

/** Make an authenticated API request */
async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...(options.headers as Record<string, string> ?? {}),
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ApiError(res.status, body || res.statusText);
  }

  if (res.headers.get("content-type")?.includes("application/json")) {
    return res.json() as Promise<T>;
  }

  return undefined as T;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/* ── Auth ─────────────────────────────────────────────── */

export async function register(username: string, password: string): Promise<{ token: string }> {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function login(username: string, password: string): Promise<{ token: string }> {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

/* ── State Sync ──────────────────────────────────────── */

export async function syncState(stateJson: string): Promise<void> {
  await request("/sync/state", {
    method: "PUT",
    body: stateJson,
  });
}

export async function fetchState(): Promise<string> {
  return request("/sync/state");
}

/* ── Focus Sessions ──────────────────────────────────── */

export async function logSession(session: unknown): Promise<void> {
  await request("/focus/sessions", {
    method: "POST",
    body: JSON.stringify(session),
  });
}

/* ── Materials ───────────────────────────────────────── */

export async function uploadMaterial(
  courseId: string,
  file: File
): Promise<{ id: string }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("courseId", courseId);

  const res = await fetch(`${BASE_URL}/materials/upload`, {
    method: "POST",
    headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
    body: formData,
  });

  if (!res.ok) throw new ApiError(res.status, await res.text());
  return res.json() as Promise<{ id: string }>;
}

/* ── Chat ─────────────────────────────────────────────── */

export async function sendChatMessage(
  threadId: string,
  content: string,
  courseId?: string
): Promise<ReadableStream<Uint8Array> | null> {
  const res = await fetch(`${BASE_URL}/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
    body: JSON.stringify({ threadId, content, courseId }),
  });

  if (!res.ok) throw new ApiError(res.status, await res.text());
  return res.body;
}

/* ── Calendar ─────────────────────────────────────────── */

export async function importCalendar(
  name: string,
  url: string
): Promise<{ sourceId: string; eventCount: number }> {
  return request("/calendar/import", {
    method: "POST",
    body: JSON.stringify({ name, url }),
  });
}

/* ── Provider Secrets ─────────────────────────────────── */

export async function setProviderSecret(
  providerId: string,
  apiKey: string
): Promise<void> {
  await request("/providers/secret", {
    method: "PUT",
    body: JSON.stringify({ providerId, apiKey }),
  });
}
