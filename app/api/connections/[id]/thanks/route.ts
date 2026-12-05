import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { sendThanks } from "@/lib/history/service";
import { handle, ok, parseBody, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** „Dziękuję” from the senior, once per connection, after both confirmed. */
export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const id = parseId((await ctx.params).id);
  const body = await parseBody(req, events.thanksBody);
  return ok(events.thanksData, await sendThanks(user.id, id, body));
});
