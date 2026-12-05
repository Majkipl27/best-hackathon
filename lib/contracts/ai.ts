/** AI & voice routes (PROJECT.md §21). */
import { z } from "zod";

import { announcementParseResult, id, interviewResult } from "./common";

// POST /api/interview (streaming optional)
export const interviewBody = z.object({
  sessionId: id.optional(),
  answer: z.string().trim().max(4000).optional(),
});
export const interviewData = z.object({ sessionId: id, result: interviewResult });

// POST /api/announcements/parse
export const announcementParseBody = z.object({ text: z.string().trim().min(1).max(4000) });
/** `{ draft, followUp }` or, for a serious topic, `{ draft: null, followUp: null, support }`. */
export const announcementParseData = announcementParseResult;

// POST /api/connections/:id/draft-intro
// `:id` = an open announcement id (before „Chętnie pomogę”; POST /api/connections takes the intro)
// or the volunteer's own connection id.
export const draftIntroData = z.object({ intro: z.string() });
