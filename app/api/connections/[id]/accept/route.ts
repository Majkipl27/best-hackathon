import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseBody, parseId } from "@/lib/http";
import { fixtureConnection } from "@/lib/matching/fixtures";

type Ctx = { params: Promise<{ id: string }> };

// STUB
export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const id = parseId((await ctx.params).id);
  const body = await parseBody(req, matching.connectionActionBody);
  return ok(matching.connectionData, fixtureConnection(user.id, { id, status: "accepted", scheduledFor: body.scheduledFor ?? null }));
});
