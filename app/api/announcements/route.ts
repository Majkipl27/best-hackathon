import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";
import { createAnnouncement } from "@/lib/matching/service";

export const POST = handle(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, matching.announcementCreateBody);
  return ok(matching.announcementData, await createAnnouncement(user.id, body), { status: 201 });
});
