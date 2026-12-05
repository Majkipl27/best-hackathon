import { requireUser } from "@/lib/auth";
import { ai } from "@/lib/contracts";
import { FIXTURE_DONE, FIXTURE_QUESTIONS } from "@/lib/ai/fixtures";
import { handle, ok, parseBody } from "@/lib/http";

/**
 * STUB (fixtures). POST /api/interview — §21.
 * - no sessionId → first question
 * - sessionId + answer → next question, after the last one → done
 * - sessionId without answer → done („Wystarczy”)
 * - an answer containing "kryzys" → support (to build the support screen)
 */
const steps = new Map<string, number>();

export const POST = handle(async (req) => {
  await requireUser(req);
  const body = await parseBody(req, ai.interviewBody);

  if (!body.sessionId) {
    const sessionId = crypto.randomUUID();
    steps.set(sessionId, 0);
    return ok(ai.interviewData, {
      sessionId,
      result: { status: "continue", question: FIXTURE_QUESTIONS[0] },
    });
  }

  const sessionId = body.sessionId;
  if (body.answer?.toLowerCase().includes("kryzys")) {
    return ok(ai.interviewData, {
      sessionId,
      result: { status: "support", topic: "kryzys", immediateDanger: false },
    });
  }
  const step = (steps.get(sessionId) ?? 0) + 1;
  steps.set(sessionId, step);
  if (!body.answer || step >= FIXTURE_QUESTIONS.length) {
    return ok(ai.interviewData, { sessionId, result: FIXTURE_DONE });
  }
  return ok(ai.interviewData, {
    sessionId,
    result: { status: "continue", question: FIXTURE_QUESTIONS[step] },
  });
});
