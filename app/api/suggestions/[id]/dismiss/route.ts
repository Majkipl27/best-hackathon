import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

// STUB
export const POST = handle(async (req, ctx: Ctx) => {
  await requireUser(req);
  parseId((await ctx.params).id);
  return ok(matching.suggestionDismissData, { ok: true });
});
