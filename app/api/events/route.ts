import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { listEventItems } from "@/lib/events/service";
import { handle, ok, parseQuery } from "@/lib/http";

/** Upcoming events (?from&to), soonest first; default from = now (events not yet ended). */
export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  const filter = parseQuery(req, events.eventsQuery);
  return ok(events.eventsData, await listEventItems(user.id, filter));
});
