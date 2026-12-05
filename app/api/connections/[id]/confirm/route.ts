import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { confirm } from "@/lib/history/service";
import { handle, ok, parseBody, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** „Spotkaliście się?” → ok | problem (+ note, + time spent for the helper). */
export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const id = parseId((await ctx.params).id);
  const body = await parseBody(req, events.confirmBody);
  return ok(events.confirmData, await confirm(user.id, id, body));
});
