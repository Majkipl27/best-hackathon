import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { fixtureEvents } from "@/lib/events/fixtures";
import { handle, ok, parseQuery } from "@/lib/http";

/** Upcoming events (?from&to). STUB. */
export const GET = handle(async (req) => {
  await connection();
  await requireUser(req);
  parseQuery(req, events.eventsQuery);
  return ok(events.eventsData, fixtureEvents);
});
