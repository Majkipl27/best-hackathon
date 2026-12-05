/**
 * zod schemas for the shared enums and entities of PROJECT.md §21.
 * Each schema is checked against lib/types.ts at the bottom of this file:
 * if the two drift apart, `pnpm typecheck` fails.
 */
import { z } from "zod";

import type * as T from "../types";
import {
  AGE_RANGES,
  ANNOUNCEMENT_SOURCES,
  ANNOUNCEMENT_STATUSES,
  CONNECTION_STATUSES,
  HELP_MODES,
  NOTIFICATION_KINDS,
  ORG_KINDS,
  ORG_ROLES,
  PRESETS,
  PROPOSAL_STATUSES,
  SUGGEST_FREQUENCIES,
  SUPPORT_TOPICS,
  THEMES,
  URGENCIES,
} from "./enums";

// ---- primitives ----
export const id = z.uuid();
/** ISO 8601 timestamp, e.g. from Date.toISOString(). */
export const isoDate = z.iso.datetime({ offset: true });
export const ok = z.object({ ok: z.literal(true) });

// ---- enums ----
export const preset = z.enum(PRESETS);
export const theme = z.enum(THEMES);
export const fontScale = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export const ageRange = z.enum(AGE_RANGES);
export const helpMode = z.enum(HELP_MODES);
export const urgency = z.enum(URGENCIES);
export const announcementStatus = z.enum(ANNOUNCEMENT_STATUSES);
export const announcementSource = z.enum(ANNOUNCEMENT_SOURCES);
export const connectionStatus = z.enum(CONNECTION_STATUSES);
export const supportTopic = z.enum(SUPPORT_TOPICS);
export const suggestFrequency = z.enum(SUGGEST_FREQUENCIES);
export const notificationKind = z.enum(NOTIFICATION_KINDS);
const confirmationValue = z.enum(["ok", "problem"]);

// ---- entities ----
export const profile = z.object({
  id,
  firstName: z.string(),
  district: z.string(),
  city: z.string(),
  isSenior: z.boolean(),
  canHelp: z.boolean(),
  ageRange: ageRange.nullable(),
  preset,
  theme,
  fontScale,
  voiceMode: z.boolean(),
  addressForm: z.string().nullable(),
  onboardingDone: z.boolean(),
});

export const availability = z.object({
  morning: z.boolean(),
  afternoon: z.boolean(),
  evening: z.boolean(),
  weekend: z.boolean(),
});

export const volunteerSettings = z.object({
  categoryIds: z.array(z.int().positive()),
  availability,
  maxDistanceKm: z.number().positive().max(50),
  suggestFrequency,
  acceptsUrgent: z.boolean(),
  acceptsPhoneHelp: z.boolean(),
});

export const helpCategory = z.object({
  id: z.int(),
  slug: z.string(),
  namePl: z.string(),
  icon: z.string(),
});

export const announcement = z.object({
  id,
  seniorId: id,
  seniorFirstName: z.string(),
  addressForm: z.string().nullable(),
  categoryId: z.int(),
  title: z.string(),
  description: z.string(),
  whenText: z.string(),
  startsAt: isoDate.nullable(),
  district: z.string(),
  distanceKm: z.number().nullable(),
  mode: z.array(helpMode),
  urgency,
  source: announcementSource,
  eventId: id.nullable(),
  status: announcementStatus,
  createdAt: isoDate,
});

export const eventAccessibility = z.object({
  wheelchair: z.boolean().optional(),
  toilet: z.boolean().optional(),
  quietRoom: z.boolean().optional(),
  notes: z.string().optional(),
});

export const eventItem = z.object({
  id,
  orgId: id,
  orgName: z.string(),
  title: z.string(),
  description: z.string(),
  placeName: z.string(),
  address: z.string(),
  startsAt: isoDate,
  endsAt: isoDate,
  capacity: z.int().nullable(),
  spotsLeft: z.int().nullable(),
  category: z.string(),
  accessibility: eventAccessibility,
  isFree: z.boolean(),
  seniorsTeach: z.boolean(),
  volunteersNeeded: z.int(),
  mySignup: z
    .object({
      role: z.enum(["participant", "helper"]),
      status: z.enum(["going", "waitlist"]),
      needsCompanion: z.boolean(),
    })
    .nullable(),
});

export const suggestion = z.object({
  id,
  kind: z.enum(["announcement", "event"]),
  announcement: announcement.optional(),
  event: eventItem.optional(),
  reasonText: z.string(),
  reasons: z.array(z.string()),
  sentAt: isoDate,
});

export const connection = z.object({
  id,
  announcementId: id,
  helperId: id,
  seniorId: id,
  helperFirstName: z.string(),
  seniorFirstName: z.string(),
  seniorAddressForm: z.string().nullable(),
  status: connectionStatus,
  scheduledFor: isoDate.nullable(),
  phone: z.string().nullable(),
  myPhoneShared: z.boolean(),
  intro: z.string().nullable(),
  myConfirmation: confirmationValue.nullable(),
  otherConfirmation: confirmationValue.nullable(),
  thanks: z.object({ message: z.string(), createdAt: isoDate }).nullable(),
  createdAt: isoDate,
});

export const message = z.object({
  id,
  connectionId: id,
  senderId: id,
  body: z.string(),
  createdAt: isoDate,
});

export const eventProposal = z.object({
  id,
  text: z.string(),
  category: z.string().nullable(),
  canLead: z.boolean(),
  status: z.enum(["new", "accepted", "declined"]),
  createdAt: isoDate,
});

export const historyEntry = z.object({
  kind: z.enum(["help", "event_helper"]),
  date: isoDate,
  categoryId: z.int().nullable(),
  title: z.string(),
  durationMinutes: z.int().nullable(),
  thanks: z.string().nullable(),
});

export const history = z.object({
  totals: z.object({ helps: z.int(), minutes: z.int(), eventsHelped: z.int() }),
  entries: z.array(historyEntry),
});

export const supportResource = z.object({
  id,
  topic: z.union([supportTopic, z.literal("all")]),
  name: z.string(),
  phone: z.string(),
  hoursText: z.string(),
  is247: z.boolean(),
});

export const notification = z.object({
  id,
  kind: notificationKind,
  params: z.record(z.string(), z.union([z.string(), z.number()])),
  readAt: isoDate.nullable(),
  createdAt: isoDate,
});

// ---- AI ----
export const interviewTurn = z.object({
  role: z.enum(["assistant", "user"]),
  text: z.string(),
});

export const suggestedAnnouncement = z.object({
  categorySlug: z.string(),
  title: z.string().min(1).max(120),
  description: z.string().max(1000),
  whenText: z.string().max(200),
  mode: z.array(helpMode).min(1),
  urgency,
  evidence: z.string().max(500),
});

export const eventProposalDraft = z.object({
  text: z.string(),
  category: z.string().nullable(),
  canLead: z.boolean(),
});

export const supportSignal = z.object({ topic: supportTopic, immediateDanger: z.boolean() });

export const announcementParseResult = z.union([
  z.object({ draft: suggestedAnnouncement, followUp: z.string().nullable() }),
  z.object({ draft: z.null(), followUp: z.null(), support: supportSignal }),
]);

export const interviewResult = z.discriminatedUnion("status", [
  z.object({ status: z.literal("continue"), question: z.string() }),
  z.object({
    status: z.literal("done"),
    addressForm: z.string().nullable(),
    announcements: z.array(suggestedAnnouncement).max(3),
    eventMatches: z.array(id),
    eventProposal: eventProposalDraft.nullable(),
  }),
  z.object({ status: z.literal("support"), topic: supportTopic, immediateDanger: z.boolean() }),
]);

// ---- organization panel & support queue (M7) ----
export const orgMembership = z.object({
  orgId: id,
  orgName: z.string(),
  kind: z.enum(ORG_KINDS),
  role: z.enum(ORG_ROLES),
  supportTopics: z.array(supportTopic),
});

export const orgEventInput = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(4000),
  placeName: z.string().trim().min(1).max(200),
  address: z.string().trim().min(1).max(300),
  startsAt: isoDate,
  endsAt: isoDate,
  capacity: z.int().positive().nullable(),
  category: z.string().trim().min(1).max(60),
  accessibility: eventAccessibility,
  isFree: z.boolean(),
  seniorsTeach: z.boolean(),
  volunteersNeeded: z.int().min(0).max(100),
  fromProposalId: id.optional(),
});

export const orgEvent = eventItem.extend({
  goingCount: z.int(),
  waitlistCount: z.int(),
  helpersGoing: z.int(),
  fromProposalId: id.nullable(),
});

export const orgProposal = z.object({
  id,
  text: z.string(),
  category: z.string().nullable(),
  canLead: z.boolean(),
  status: z.enum(PROPOSAL_STATUSES),
  createdAt: isoDate,
  seniorFirstName: z.string(),
  district: z.string(),
  orgName: z.string().nullable(),
  eventId: id.nullable(),
});

export const orgSupportContact = z.object({
  id,
  topic: supportTopic,
  firstName: z.string(),
  phone: z.string().nullable(),
  consentAt: isoDate,
  dueAt: isoDate,
  status: z.enum(["new", "contacted", "closed"]),
  remindedAt: isoDate.nullable(),
  escalatedAt: isoDate.nullable(),
});

export const reportItem = z.object({
  id,
  createdAt: isoDate,
  reason: z.string(),
  reporterFirstName: z.string(),
  targetFirstName: z.string(),
  targetId: id,
  connectionId: id.nullable(),
  eventId: id.nullable(),
  eventTitle: z.string().nullable(),
  reviewedAt: isoDate.nullable(),
});

// ---- compile-time check: zod output === lib/types.ts ----
type Equals<A, B> =
  (<X>() => X extends A ? 1 : 2) extends <X>() => X extends B ? 1 : 2 ? true : false;
type Same<S extends z.ZodType, U> = Equals<z.output<S>, U>;

export type _ContractChecks = [
  Same<typeof preset, T.Preset>,
  Same<typeof theme, T.Theme>,
  Same<typeof fontScale, T.FontScale>,
  Same<typeof ageRange, T.AgeRange>,
  Same<typeof notificationKind, T.NotificationKind>,
  Same<typeof profile, T.Profile>,
  Same<typeof volunteerSettings, T.VolunteerSettings>,
  Same<typeof helpCategory, T.HelpCategory>,
  Same<typeof announcement, T.Announcement>,
  Same<typeof suggestion, T.Suggestion>,
  Same<typeof connection, T.Connection>,
  Same<typeof message, T.Message>,
  Same<typeof eventItem, T.EventItem>,
  Same<typeof eventProposal, T.EventProposal>,
  Same<typeof historyEntry, T.HistoryEntry>,
  Same<typeof history, T.History>,
  Same<typeof supportResource, T.SupportResource>,
  Same<typeof notification, T.Notification>,
  Same<typeof interviewTurn, T.InterviewTurn>,
  Same<typeof suggestedAnnouncement, T.SuggestedAnnouncement>,
  Same<typeof interviewResult, T.InterviewResult>,
  Same<typeof supportSignal, T.SupportSignal>,
  Same<typeof announcementParseResult, T.AnnouncementParseResult>,
  Same<typeof orgMembership, T.OrgMembership>,
  Same<typeof orgEventInput, T.OrgEventInput>,
  Same<typeof orgEvent, T.OrgEvent>,
  Same<typeof orgProposal, T.OrgProposal>,
  Same<typeof orgSupportContact, T.OrgSupportContact>,
  Same<typeof reportItem, T.ReportItem>,
];
const _allTrue: _ContractChecks = [
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
];
void _allTrue;
