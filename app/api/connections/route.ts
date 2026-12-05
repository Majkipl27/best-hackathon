import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";
import { listConnections, offerHelp } from "@/lib/matching/service";

export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  return ok(matching.connectionsData, await listConnections(user.id));
});

/** „Chętnie pomogę”: the caller (helper) offers help on an announcement. */
export const POST = handle(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, matching.connectionCreateBody);
  return ok(matching.connectionData, await offerHelp(user.id, body), { status: 201 });
});
