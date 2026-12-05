import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { fixtureProposals } from "@/lib/events/fixtures";
import { handle, ok } from "@/lib/http";

/** My event proposals. STUB. */
export const GET = handle(async (req) => {
  await connection();
  await requireUser(req);
  return ok(events.eventProposalsMineData, fixtureProposals);
});
