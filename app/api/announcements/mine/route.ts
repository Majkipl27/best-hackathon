import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok } from "@/lib/http";
import { fixtureAnnouncements } from "@/lib/matching/fixtures";

// STUB
export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  return ok(
    matching.announcementsMineData,
    fixtureAnnouncements().map((a) => ({ ...a, seniorId: user.id, distanceKm: null })),
  );
});
