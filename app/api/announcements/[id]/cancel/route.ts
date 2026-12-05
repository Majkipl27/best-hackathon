import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseId } from "@/lib/http";
import { cancelAnnouncement } from "@/lib/matching/service";

type Ctx = { params: Promise<{ id: string }> };

export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const id = parseId((await ctx.params).id);
  return ok(matching.announcementData, await cancelAnnouncement(user.id, id));
});
