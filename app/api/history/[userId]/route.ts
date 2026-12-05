import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { getHistory } from "@/lib/history/service";
import { handle, ok, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ userId: string }> };

/** Volunteer history: confirmed helps + event helping, with totals. Thank-yous only for self. */
export const GET = handle(async (req, ctx: Ctx) => {
  await connection();
  const user = await requireUser(req);
  const userId = parseId((await ctx.params).userId);
  return ok(events.historyData, await getHistory(user.id, userId));
});
