/** Events & history routes (PROJECT.md §21): confirm, thanks, history, events, proposals, support. */
import { z } from "zod";

import {
  connection,
  eventItem,
  eventProposal,
  history,
  isoDate,
  supportResource,
  supportTopic,
} from "./common";

// POST /api/connections/:id/confirm
export const confirmBody = z.object({
  outcome: z.enum(["ok", "problem"]),
  note: z.string().trim().max(1000).optional(),
  durationMinutes: z
    .int()
    .positive()
    .max(24 * 60)
    .optional(),
});
export const confirmData = connection;

// POST /api/connections/:id/thanks
export const thanksBody = z.object({ message: z.string().trim().max(1000).optional() });
export const thanksData = connection;

// GET /api/history/:userId
export const historyData = history;

// GET /api/events?from&to · GET /api/events/:id
export const eventsQuery = z.object({ from: isoDate.optional(), to: isoDate.optional() });
export const eventsData = z.array(eventItem);
export const eventData = eventItem;

// POST /api/events/:id/signup · POST /api/events/:id/cancel
export const eventSignupBody = z.object({
  role: z.enum(["participant", "helper"]),
  needsCompanion: z.boolean(),
});

// POST /api/event-proposals · GET /api/event-proposals/mine
export const eventProposalBody = z.object({
  text: z.string().trim().min(1).max(2000),
  category: z.string().trim().max(60).optional(),
  canLead: z.boolean(),
});
export const eventProposalData = eventProposal;
export const eventProposalsMineData = z.array(eventProposal);

// GET /api/support/resources?topic (24/7 first outside working hours)
export const supportResourcesQuery = z.object({ topic: supportTopic.optional() });
export const supportResourcesData = z.array(supportResource);

// GET /api/support/callback?topic — can a partner foundation call back about this topic?
// No side effects: creates no contact row (asked before showing „Czy chce Pani, żeby zadzwonił…”).
export const supportCallbackQuery = z.object({ topic: supportTopic });
export const supportCallbackData = z.object({ available: z.boolean() });

// POST /api/support/contacts
export const supportContactBody = z.object({ topic: supportTopic });
export const supportContactData = z.union([
  z.object({ expectedBy: isoDate, orgName: z.string() }),
  z.object({ noOrg: z.literal(true) }),
]);
