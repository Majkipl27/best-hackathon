import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseQuery } from "@/lib/http";
import { nearbyAnnouncements } from "@/lib/matching/service";

export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  const filter = parseQuery(req, matching.announcementsNearbyQuery);
  return ok(matching.announcementsNearbyData, await nearbyAnnouncements(user.id, filter));
});
