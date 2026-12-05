import { requireUser } from "@/lib/auth";
import { ai } from "@/lib/contracts";
import { FIXTURE_PARSE } from "@/lib/ai/fixtures";
import { handle, ok, parseBody } from "@/lib/http";

/** STUB (fixtures). POST /api/announcements/parse — §21. */
export const POST = handle(async (req) => {
  await requireUser(req);
  await parseBody(req, ai.announcementParseBody);
  return ok(ai.announcementParseData, FIXTURE_PARSE);
});
