import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { fixtureEvents } from "@/lib/events/fixtures";
import { handle, ok, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** Cancel my sign-up (one tap). STUB. */
export const POST = handle(async (req, ctx: Ctx) => {
  await requireUser(req);
  const id = parseId((await ctx.params).id);
  return ok(events.eventData, { ...fixtureEvents[0], id, mySignup: null });
});
