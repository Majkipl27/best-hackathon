import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseId } from "@/lib/http";
import { fixtureAnnouncement } from "@/lib/matching/fixtures";

type Ctx = { params: Promise<{ id: string }> };

// STUB
export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const id = parseId((await ctx.params).id);
  return ok(
    matching.announcementData,
    fixtureAnnouncement({ id, seniorId: user.id, status: "cancelled", distanceKm: null }),
  );
});
