import { sql } from "drizzle-orm";
import { connection } from "next/server";

import { db } from "@/db";

/** Liveness + DB check for docker compose and the fresh-clone test. */
export async function GET() {
  // Opt out of prerendering: this handler must hit the DB on every request.
  await connection();
  try {
    await db.execute(sql`select 1`);
    return Response.json({ data: { ok: true } });
  } catch {
    return Response.json(
      { error: { code: "db_unavailable", message: "Database is not reachable" } },
      { status: 503 },
    );
  }
}
