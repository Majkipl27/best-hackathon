import { requireUser } from "@/lib/auth";
import { ai } from "@/lib/contracts";
import { interviewTurn } from "@/lib/ai/interview";
import { handle, ok, parseBody } from "@/lib/http";

/**
 * POST /api/interview — §21. One call = one turn of the senior interview (lib/ai/interview.ts).
 * `sessionId` without `answer` = „Wystarczy” (suggestions now). 409 `session_closed` after
 * a serious topic ended the session.
 */
export const POST = handle(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, ai.interviewBody);
  return ok(ai.interviewData, await interviewTurn(user.id, body));
});
