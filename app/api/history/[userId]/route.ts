import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { fixtureHistory } from "@/lib/events/fixtures";
import { handle, ok, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ userId: string }> };

/** Volunteer history: confirmed helps + event helping. STUB. */
export const GET = handle(async (req, ctx: Ctx) => {
  await connection();
  await requireUser(req);
  parseId((await ctx.params).userId);
  return ok(events.historyData, fixtureHistory);
});
