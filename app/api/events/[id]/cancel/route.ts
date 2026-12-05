import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { cancelSignup } from "@/lib/events/service";
import { handle, ok, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** Cancel my sign-up (one tap); the first on the waitlist moves up. */
export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const id = parseId((await ctx.params).id);
  return ok(events.eventData, await cancelSignup(user.id, id));
});
