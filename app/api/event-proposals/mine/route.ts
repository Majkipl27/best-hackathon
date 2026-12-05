import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { myProposals } from "@/lib/events/service";
import { handle, ok } from "@/lib/http";

/** My event proposals, newest first. */
export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  return ok(events.eventProposalsMineData, await myProposals(user.id));
});
