import type { z } from "zod";

import { ai, SUPPORT_TOPICS } from "@/lib/contracts";
import type { SupportTopic } from "@/lib/types";

import { ApiClientError, apiSend } from "./client";

/**
 * Typed client for the AI & voice routes (PROJECT.md §21).
 *
 *   const { sessionId, result } = await interview();                // start → first question
 *   await interview({ sessionId, answer: "Mieszkam sama…" });       // next turn
 *   await interview({ sessionId });                                 // „Wystarczy” → suggestions now
 *
 * result.status: 'continue' → show and read `question`; 'done' → announcement cards
 * (empty `announcements` → show the category tiles); 'support' → fixed support screen (§5.2).
 * After 'support' the session is closed: never call it again (the server answers 409).
 */

export const interview = (body: { sessionId?: string; answer?: string } = {}) =>
  apiSend("POST", "/api/interview", ai.interviewData, body);

export type ParsedAnnouncement = z.output<typeof ai.announcementParseData>;
export type SupportSignal = { topic: SupportTopic; immediateDanger: boolean };

/**
 * Custom announcement: one sentence or a transcript → a draft to confirm, or `{ support }`
 * when the sentence describes a serious situation (then show the support screen, not a draft).
 */
export async function parseAnnouncement(
  text: string,
): Promise<(ParsedAnnouncement & { support?: never }) | { support: SupportSignal }> {
  try {
    return await apiSend("POST", "/api/announcements/parse", ai.announcementParseData, { text });
  } catch (err) {
    if (err instanceof ApiClientError && err.code === "support") {
      const [topic, danger] = err.message.split(":");
      if ((SUPPORT_TOPICS as readonly string[]).includes(topic)) {
        return { support: { topic: topic as SupportTopic, immediateDanger: danger === "danger" } };
      }
    }
    throw err;
  }
}

/**
 * Volunteer's editable first message. `id` = an open announcement id (before „Chętnie
 * pomogę”, then pass the text to createConnection) or the volunteer's connection id.
 */
export const draftIntro = (id: string) =>
  apiSend("POST", `/api/connections/${id}/draft-intro`, ai.draftIntroData);
