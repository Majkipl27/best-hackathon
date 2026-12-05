import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseQuery } from "@/lib/http";
import { fixtureAnnouncements } from "@/lib/matching/fixtures";

// STUB
export const GET = handle(async (req) => {
  await connection();
  await requireUser(req);
  const { categoryId, maxKm } = parseQuery(req, matching.announcementsNearbyQuery);
  const list = fixtureAnnouncements().filter(
    (a) =>
      (categoryId == null || a.categoryId === categoryId) &&
      (maxKm == null || (a.distanceKm ?? 0) <= maxKm),
  );
  return ok(matching.announcementsNearbyData, list);
});
