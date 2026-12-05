import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { fixtureConnection } from "@/lib/events/fixtures";
import { handle, ok, parseBody, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** „Spotkaliście się?” → ok | problem (+ note, + time spent for the helper). STUB. */
export const POST = handle(async (req, ctx: Ctx) => {
  await requireUser(req);
  const id = parseId((await ctx.params).id);
  const body = await parseBody(req, events.confirmBody);
  const c = fixtureConnection(id);
  return ok(events.confirmData, { ...c, myConfirmation: body.outcome });
});
