/** AI & voice routes (PROJECT.md §21). */
import { z } from "zod";

import { id, interviewResult, suggestedAnnouncement } from "./common";

// POST /api/interview (streaming optional)
export const interviewBody = z.object({
  sessionId: id.optional(),
  answer: z.string().trim().max(4000).optional(),
});
export const interviewData = z.object({ sessionId: id, result: interviewResult });

// POST /api/announcements/parse
export const announcementParseBody = z.object({ text: z.string().trim().min(1).max(4000) });
export const announcementParseData = z.object({
  draft: suggestedAnnouncement,
  followUp: z.string().nullable(),
});

// POST /api/connections/:id/draft-intro
export const draftIntroData = z.object({ intro: z.string() });
