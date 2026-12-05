import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { serverEnv } from "@/lib/env";
import * as schema from "./schema";

/**
 * Shared Drizzle client. Only lib/<area>/queries.ts may import this (PROJECT.md §20).
 * The connection is reused across hot reloads in dev.
 */
const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

function connection() {
  globalForDb.pg ??= postgres(serverEnv().DATABASE_URL, { max: 10 });
  return globalForDb.pg;
}

export const db = drizzle({ client: connection(), schema, casing: "snake_case" });
export type Db = typeof db;
