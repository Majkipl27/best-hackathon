import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { fixtureEvents } from "@/lib/events/fixtures";
import { handle, ok, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** Event details. STUB. */
export const GET = handle(async (req, ctx: Ctx) => {
  await connection();
  await requireUser(req);
  const id = parseId((await ctx.params).id);
  return ok(events.eventData, { ...fixtureEvents[0], id });
});
