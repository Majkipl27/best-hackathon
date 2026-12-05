import type { z } from "zod";

/**
 * Shared fetch helper for the typed clients in lib/api/<area>.ts (PROJECT.md §20).
 * Components never call fetch('/api/...') directly; they call the area client, which calls this.
 *
 *   export const getMe = () => apiGet("/api/me", account.meData);
 *   export const patchMe = (body: MePatch) => apiSend("PATCH", "/api/me", account.meData, body);
 *
 * Responses are parsed with the contract, so a stub that drifts from §21 fails loudly.
 */

export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

export function withQuery(path: string, query?: Query) {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v != null) params.set(k, String(v));
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

async function request<S extends z.ZodType>(
  method: string,
  path: string,
  schema: S,
  body?: unknown,
): Promise<z.output<S>> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
    });
  } catch {
    throw new ApiClientError(0, "network", "No connection");
  }
  let json: { data?: unknown; error?: { code: string; message: string } };
  try {
    json = await res.json();
  } catch {
    throw new ApiClientError(res.status, "invalid_response", `Unexpected response (${res.status})`);
  }
  if (!res.ok || json.error) {
    const e = json.error ?? { code: "http_error", message: `HTTP ${res.status}` };
    throw new ApiClientError(res.status, e.code, e.message);
  }
  const parsed = schema.safeParse(json.data);
  if (!parsed.success) {
    console.error(`[api] ${method} ${path}: response does not match the contract`, parsed.error);
    throw new ApiClientError(res.status, "contract", "Response does not match the contract");
  }
  return parsed.data;
}

export function apiGet<S extends z.ZodType>(path: string, schema: S, query?: Query) {
  return request("GET", withQuery(path, query), schema);
}

export function apiSend<S extends z.ZodType>(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  schema: S,
  body?: unknown,
) {
  return request(method, path, schema, body ?? {});
}
