import { ai } from "@/lib/contracts";

import { apiSend } from "./client";

/**
 * Typed client for the AI & voice routes (PROJECT.md §21).
 *
 *   const { sessionId, result } = await interview();                // start → first question
 *   await interview({ sessionId, answer: "Mieszkam sama…" });       // next turn
 *   await interview({ sessionId });                                 // „Wystarczy” → suggestions now
 *
 * result.status: 'continue' → show/read `question`; 'done' → announcement cards;
 * 'support' → fixed support screen (§5.2); the session is closed, never call it again.
 */

export const interview = (body: { sessionId?: string; answer?: string } = {}) =>
  apiSend("POST", "/api/interview", ai.interviewData, body);

/** Custom announcement: one sentence or a transcript → a draft to confirm. */
export const parseAnnouncement = (text: string) =>
  apiSend("POST", "/api/announcements/parse", ai.announcementParseData, { text });

/** Volunteer's editable first message for a connection. */
export const draftIntro = (connectionId: string) =>
  apiSend("POST", `/api/connections/${connectionId}/draft-intro`, ai.draftIntroData);
