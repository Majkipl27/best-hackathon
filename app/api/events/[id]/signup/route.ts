import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { signUp } from "@/lib/events/service";
import { handle, ok, parseBody, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** „Zapisz się” (participant) or „Pomogę przy wydarzeniu” (helper). Full → waitlist. */
export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const id = parseId((await ctx.params).id);
  const body = await parseBody(req, events.eventSignupBody);
  return ok(events.eventData, await signUp(user.id, id, body));
});
