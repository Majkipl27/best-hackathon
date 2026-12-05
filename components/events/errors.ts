import { ApiClientError } from "@/lib/api/client";
import { pl } from "@/lib/copy/pl";

/** Polish text for an API error: a known code from the section's `errors`, else the generic one. */
export function errorText(err: unknown, known: Record<string, string>): string {
  if (err instanceof ApiClientError && known[err.code]) return known[err.code];
  return pl.states.errorBody;
}

export const isSignedOut = (err: unknown) => err instanceof ApiClientError && err.status === 401;
