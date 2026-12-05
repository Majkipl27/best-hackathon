import "server-only";

import { z } from "zod";

import type { ApiError as ApiErrorBody } from "../types";

/**
 * Route handler helpers (PROJECT.md §20). Every handler responds with
 * `{ data }` or `{ error: { code, message } }` and a proper HTTP status.
 *
 *   export const POST = handle(async (req) => {
 *     const user = await requireUser(req);
 *     const body = await parseBody(req, matching.messageCreateBody);
 *     return ok(matching.messageData, await sendMessage(user.id, body));
 *   });
 *
 * Safe to import from the worker (no Next.js module is loaded at import time).
 */

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (message = "Invalid request", code = "bad_request") =>
  new ApiError(400, code, message);
export const unauthorized = (message = "Sign in first") =>
  new ApiError(401, "unauthorized", message);
export const forbidden = (message = "Not allowed") => new ApiError(403, "forbidden", message);
export const notFound = (message = "Not found") => new ApiError(404, "not_found", message);
export const conflict = (message: string, code = "conflict") => new ApiError(409, code, message);

/** `{ data }` response. The data is validated against its contract, so a handler can't drift from §21. */
export function ok<S extends z.ZodType>(
  schema: S,
  data: z.input<S>,
  init?: ResponseInit,
): Response {
  return Response.json({ data: schema.parse(data) }, init);
}

/** `{ error }` response. */
export function fail(status: number, code: string, message: string): Response {
  const error: ApiErrorBody = { code, message };
  return Response.json({ error }, { status });
}

function zodMessage(err: z.ZodError) {
  return err.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
}

/** Parse a JSON body with a contract schema. 400 on invalid JSON or schema mismatch. */
export async function parseBody<S extends z.ZodType>(
  req: Request,
  schema: S,
): Promise<z.output<S>> {
  let json: unknown;
  try {
    const text = await req.text();
    json = text ? JSON.parse(text) : {};
  } catch {
    throw badRequest("Body is not valid JSON", "invalid_json");
  }
  const result = schema.safeParse(json);
  if (!result.success) throw badRequest(zodMessage(result.error), "validation");
  return result.data;
}

/** Parse URL search params with a contract schema (use z.coerce for numbers). */
export function parseQuery<S extends z.ZodType>(req: Request, schema: S): z.output<S> {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const result = schema.safeParse(params);
  if (!result.success) throw badRequest(zodMessage(result.error), "validation");
  return result.data;
}

/** Parse a dynamic route param that must be a UUID. 404 (not 400) for anything else. */
export function parseId(value: string): string {
  if (!z.uuid().safeParse(value).success) throw notFound();
  return value;
}

/**
 * Wrap a route handler: ApiError → its status, ZodError (e.g. from ok()) → 500 contract error,
 * anything else → 500. Errors are logged on the server, never sent to the client in detail.
 */
export function handle<C>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      return await fn(req, ctx);
    } catch (err) {
      // Next.js control flow (connection() during prerender, redirect, notFound) must propagate.
      // Imported lazily: a top-level next/navigation import breaks the worker (tsx, no Next runtime),
      // and services shared with the worker import this file for ApiError & co.
      const { unstable_rethrow } = await import("next/navigation");
      unstable_rethrow(err);
      if (err instanceof ApiError) return fail(err.status, err.code, err.message);
      if (err instanceof z.ZodError) {
        console.error(
          `[api] ${req.method} ${new URL(req.url).pathname} response breaks contract`,
          err.issues,
        );
        return fail(500, "contract", "Response does not match the contract");
      }
      console.error(`[api] ${req.method} ${new URL(req.url).pathname} failed`, err);
      return fail(500, "internal", "Something went wrong");
    }
  };
}
