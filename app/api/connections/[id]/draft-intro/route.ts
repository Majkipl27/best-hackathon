import { requireUser } from "@/lib/auth";
import { ai } from "@/lib/contracts";
import { draftIntro } from "@/lib/ai/announcements";
import { handle, ok, parseId } from "@/lib/http";

/**
 * POST /api/connections/:id/draft-intro — §21. Editable first message for the volunteer.
 * `:id` = the helper's connection id, or an open announcement id before the connection exists.
 */
export const POST = handle(async (req, ctx: RouteContext<"/api/connections/[id]/draft-intro">) => {
  const user = await requireUser(req);
  const id = parseId((await ctx.params).id);
  return ok(ai.draftIntroData, await draftIntro(user.id, id));
});
