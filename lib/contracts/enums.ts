/**
 * Enum values from PROJECT.md §21, as const tuples.
 * Shared by the zod contracts (lib/contracts/*) and the Drizzle schema (db/schema.ts),
 * so this file uses no path aliases and imports nothing.
 */

export const PRESETS = ["mlody", "standard", "prosty"] as const;
export const THEMES = ["light", "dark", "contrast"] as const;
export const FONT_SCALES = [1, 2, 3] as const;
export const AGE_RANGES = ["18-34", "35-64", "65+"] as const;
export const HELP_MODES = ["in_person", "phone"] as const;
export const URGENCIES = ["normal", "soon", "urgent"] as const;
export const ANNOUNCEMENT_STATUSES = ["open", "matched", "done", "cancelled"] as const;
export const ANNOUNCEMENT_SOURCES = ["interview", "custom", "event_companion"] as const;
export const CONNECTION_STATUSES = [
  "offered",
  "accepted",
  "declined",
  "done",
  "problem",
  "cancelled",
] as const;
export const SUPPORT_TOPICS = [
  "zdrowie",
  "kryzys",
  "samotnosc",
  "przemoc",
  "socjalne",
  "oszustwo",
  "demencja",
] as const;
export const SUGGEST_FREQUENCIES = ["daily", "few_weekly", "urgent_only"] as const;
export const NOTIFICATION_KINDS = [
  "suggestion_new",
  "connection_offered",
  "connection_accepted",
  "connection_declined",
  "connection_cancelled",
  "message_new",
  "meeting_reminder",
  "confirm_prompt",
  "thanks_received",
  "thanks_reminder",
  "event_reminder",
  "event_waitlist_promoted",
  "event_invitation",
  "support_contact_reminder",
] as const;

export const SUGGESTION_KINDS = ["announcement", "event"] as const;
export const SUGGESTION_ACTIONS = ["accepted", "dismissed"] as const;
export const CONFIRMATION_OUTCOMES = ["ok", "problem"] as const;
export const SIGNUP_ROLES = ["participant", "helper"] as const;
/** DB keeps 'cancelled' rows; the API (EventItem.mySignup) only exposes going | waitlist. */
export const SIGNUP_STATUSES = ["going", "waitlist", "cancelled"] as const;
export const PROPOSAL_STATUSES = ["new", "accepted", "declined"] as const;
export const ORG_KINDS = ["foundation", "library", "senior_club", "city", "other"] as const;
export const ORG_ROLES = ["admin", "member"] as const;
export const SUPPORT_CONTACT_STATUSES = ["new", "contacted", "closed"] as const;
