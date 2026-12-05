import { requireUser } from "@/lib/auth";
import { ai } from "@/lib/contracts";
import { parseAnnouncement } from "@/lib/ai/announcements";
import { handle, ok, parseBody } from "@/lib/http";

/**
 * POST /api/announcements/parse — §21. One sentence → draft to confirm.
 * 422 `support` (message "<topic>" or "<topic>:danger") when it describes a serious situation.
 */
export const POST = handle(async (req) => {
  await requireUser(req);
  const { text } = await parseBody(req, ai.announcementParseBody);
  return ok(ai.announcementParseData, await parseAnnouncement(text));
});
