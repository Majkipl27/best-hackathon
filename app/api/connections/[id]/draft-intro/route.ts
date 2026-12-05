import { requireUser } from "@/lib/auth";
import { ai } from "@/lib/contracts";
import { FIXTURE_INTRO } from "@/lib/ai/fixtures";
import { handle, ok, parseId } from "@/lib/http";

/** STUB (fixtures). POST /api/connections/:id/draft-intro — §21. */
export const POST = handle(async (req, ctx: RouteContext<"/api/connections/[id]/draft-intro">) => {
  await requireUser(req);
  parseId((await ctx.params).id);
  return ok(ai.draftIntroData, { intro: FIXTURE_INTRO });
});
