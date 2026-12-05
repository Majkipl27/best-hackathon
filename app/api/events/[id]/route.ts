import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { getEventItem } from "@/lib/events/service";
import { handle, ok, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (req, ctx: Ctx) => {
  await connection();
  const user = await requireUser(req);
  const id = parseId((await ctx.params).id);
  return ok(events.eventData, await getEventItem(user.id, id));
});
