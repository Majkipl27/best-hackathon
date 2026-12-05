import { connection } from "next/server";

import { events } from "@/lib/contracts";
import { fixtureSupportResources } from "@/lib/events/fixtures";
import { handle, ok, parseQuery } from "@/lib/http";

/** „Gdzie szukać wsparcia” (?topic). Public: no sign-in needed. STUB. */
export const GET = handle(async (req) => {
  await connection();
  const { topic } = parseQuery(req, events.supportResourcesQuery);
  const list = fixtureSupportResources.filter(
    (r) => !topic || r.topic === "all" || r.topic === topic,
  );
  return ok(events.supportResourcesData, list);
});
