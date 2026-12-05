import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseBody, parseId } from "@/lib/http";
import { connectionAction } from "@/lib/matching/service";

type Ctx = { params: Promise<{ id: string }> };

export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const id = parseId((await ctx.params).id);
  const body = await parseBody(req, matching.connectionActionBody);
  return ok(matching.connectionData, await connectionAction(user.id, id, "share-phone", body));
});
