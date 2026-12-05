import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { fixtureConnection } from "@/lib/events/fixtures";
import { handle, ok, parseBody, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** „Dziękuję” from the senior, once per connection. STUB. */
export const POST = handle(async (req, ctx: Ctx) => {
  await requireUser(req);
  const id = parseId((await ctx.params).id);
  const body = await parseBody(req, events.thanksBody);
  const thanks = { message: body.message ?? "", createdAt: new Date().toISOString() };
  return ok(events.thanksData, { ...fixtureConnection(id), thanks });
});
