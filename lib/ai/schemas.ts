import { z } from "zod";

import { HELP_MODES, SUPPORT_TOPICS, URGENCIES } from "@/lib/contracts";

/**
 * Model output schemas (structured outputs). Kept flat and without length limits: the
 * server clips and checks everything before it reaches the §21 contracts.
 */

const supportFields = {
  support_topic: z.enum(SUPPORT_TOPICS).nullable(),
  immediate_danger: z.boolean(),
};

export const interviewTurnOutput = z.object({
  ...supportFields,
  address_form: z.string().nullable(),
  next_question: z.string().nullable(),
});

const announcementOutput = z.object({
  category_slug: z.string(),
  title: z.string(),
  description: z.string(),
  when_text: z.string(),
  mode: z.array(z.enum(HELP_MODES)),
  urgency: z.enum(URGENCIES),
  evidence: z.string(),
});
export type AnnouncementOutput = z.infer<typeof announcementOutput>;

export const interviewFinishOutput = z.object({
  ...supportFields,
  address_form: z.string().nullable(),
  announcements: z.array(announcementOutput),
  event_matches: z.array(z.string()),
  event_proposal: z
    .object({ text: z.string(), category: z.string().nullable(), can_lead: z.boolean() })
    .nullable(),
});

export const parseOutput = z.object({
  ...supportFields,
  category_slug: z.string(),
  title: z.string(),
  description: z.string(),
  when_text: z.string(),
  starts_at: z.string().nullable(),
  mode: z.array(z.enum(HELP_MODES)),
  urgency: z.enum(URGENCIES),
  follow_up: z.string().nullable(),
});

export const introOutput = z.object({ intro: z.string() });
