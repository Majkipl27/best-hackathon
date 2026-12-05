import { connection } from "next/server";

import { events } from "@/lib/contracts";
import { handle, ok, parseQuery } from "@/lib/http";
import { listSupportResources } from "@/lib/support/service";

/** „Gdzie szukać wsparcia” (?topic). Public: reachable before sign-in. 24/7 first after hours. */
export const GET = handle(async (req) => {
  await connection();
  const { topic } = parseQuery(req, events.supportResourcesQuery);
  return ok(events.supportResourcesData, await listSupportResources(topic));
});
