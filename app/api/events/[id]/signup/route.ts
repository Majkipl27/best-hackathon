import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { fixtureEvents } from "@/lib/events/fixtures";
import { handle, ok, parseBody, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** „Zapisz się” (participant) or „Pomogę przy wydarzeniu” (helper). STUB. */
export const POST = handle(async (req, ctx: Ctx) => {
  await requireUser(req);
  const id = parseId((await ctx.params).id);
  const body = await parseBody(req, events.eventSignupBody);
  return ok(events.eventData, {
    ...fixtureEvents[0],
    id,
    mySignup: { role: body.role, status: "going", needsCompanion: body.needsCompanion },
  });
});
