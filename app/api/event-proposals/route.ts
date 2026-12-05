import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { proposeEvent } from "@/lib/events/service";
import { handle, ok, parseBody } from "@/lib/http";

/** „Zaproponuj wydarzenie” (voice or text; `canLead` = „Mogę to poprowadzić”). */
export const POST = handle(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, events.eventProposalBody);
  return ok(events.eventProposalData, await proposeEvent(user.id, body), { status: 201 });
});
