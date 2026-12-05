/**
 * Shared domain types, exactly PROJECT.md §21 (Foundation only, frozen after M1).
 * Changes: Request in STATUS.md → Foundation updates §21, this file, lib/contracts/ and the schema.
 *
 * API shape: camelCase, ids are UUID strings (HelpCategory.id is a number), timestamps are ISO strings.
 * The zod schemas in lib/contracts/ are checked against these types at compile time.
 */
import type {
  AGE_RANGES,
  ANNOUNCEMENT_STATUSES,
  CONNECTION_STATUSES,
  FONT_SCALES,
  HELP_MODES,
  NOTIFICATION_KINDS,
  PRESETS,
  SUGGEST_FREQUENCIES,
  SUPPORT_TOPICS,
  THEMES,
  URGENCIES,
} from "./contracts/enums";

// ---- enums ----
export type Preset = (typeof PRESETS)[number]; // 'mlody' | 'standard' | 'prosty'
export type Theme = (typeof THEMES)[number]; // 'light' | 'dark' | 'contrast'
export type FontScale = (typeof FONT_SCALES)[number]; // 1 | 2 | 3
export type AgeRange = (typeof AGE_RANGES)[number]; // '18-34' | '35-64' | '65+'
export type HelpMode = (typeof HELP_MODES)[number]; // 'in_person' | 'phone'
export type Urgency = (typeof URGENCIES)[number]; // 'normal' | 'soon' | 'urgent'
export type AnnouncementStatus = (typeof ANNOUNCEMENT_STATUSES)[number];
export type ConnectionStatus = (typeof CONNECTION_STATUSES)[number];
export type SupportTopic = (typeof SUPPORT_TOPICS)[number];
export type SuggestFrequency = (typeof SUGGEST_FREQUENCIES)[number];
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

// ---- entities (API shape, camelCase) ----
export interface Profile {
  id: string;
  firstName: string;
  district: string;
  city: string;
  isSenior: boolean;
  canHelp: boolean;
  ageRange: AgeRange | null;
  preset: Preset;
  theme: Theme;
  fontScale: FontScale;
  voiceMode: boolean;
  addressForm: string | null;
  onboardingDone: boolean;
}

export interface VolunteerSettings {
  categoryIds: number[];
  availability: { morning: boolean; afternoon: boolean; evening: boolean; weekend: boolean };
  maxDistanceKm: number;
  suggestFrequency: SuggestFrequency;
  acceptsUrgent: boolean;
  acceptsPhoneHelp: boolean;
}

export interface HelpCategory {
  id: number;
  slug: string;
  namePl: string;
  icon: string;
}

export interface Announcement {
  id: string;
  seniorId: string;
  seniorFirstName: string;
  addressForm: string | null;
  categoryId: number;
  title: string;
  description: string;
  whenText: string;
  startsAt: string | null;
  district: string;
  distanceKm: number | null;
  mode: HelpMode[];
  urgency: Urgency;
  source: "interview" | "custom" | "event_companion";
  eventId: string | null;
  status: AnnouncementStatus;
  createdAt: string;
}

export interface Suggestion {
  id: string;
  kind: "announcement" | "event";
  announcement?: Announcement;
  event?: EventItem;
  reasonText: string;
  reasons: string[];
  sentAt: string;
}

export interface Connection {
  id: string;
  announcementId: string;
  helperId: string;
  seniorId: string;
  helperFirstName: string;
  seniorFirstName: string;
  /** How the senior wants to be addressed („Pani Halino”), from profiles.address_form. */
  seniorAddressForm: string | null;
  status: ConnectionStatus;
  scheduledFor: string | null;
  /** The other person's number, only after *they* shared it. */
  phone: string | null;
  /** Whether I shared my own number in this connection (decision #30). */
  myPhoneShared: boolean;
  intro: string | null;
  myConfirmation: "ok" | "problem" | null;
  otherConfirmation: "ok" | "problem" | null;
  thanks: { message: string; createdAt: string } | null;
  createdAt: string;
}

export interface Message {
  id: string;
  connectionId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface EventItem {
  id: string;
  orgId: string;
  orgName: string;
  title: string;
  description: string;
  placeName: string;
  address: string;
  startsAt: string;
  endsAt: string;
  capacity: number | null;
  spotsLeft: number | null;
  category: string;
  accessibility: { wheelchair?: boolean; toilet?: boolean; quietRoom?: boolean; notes?: string };
  isFree: boolean;
  seniorsTeach: boolean;
  volunteersNeeded: number;
  mySignup: {
    role: "participant" | "helper";
    status: "going" | "waitlist";
    needsCompanion: boolean;
  } | null;
}

export interface EventProposal {
  id: string;
  text: string;
  category: string | null;
  canLead: boolean;
  status: "new" | "accepted" | "declined";
  createdAt: string;
}

export interface HistoryEntry {
  kind: "help" | "event_helper";
  date: string;
  categoryId: number | null;
  title: string;
  durationMinutes: number | null;
  thanks: string | null;
}

export interface History {
  totals: { helps: number; minutes: number; eventsHelped: number };
  entries: HistoryEntry[];
}

export interface SupportResource {
  id: string;
  topic: SupportTopic | "all";
  name: string;
  phone: string;
  hoursText: string;
  is247: boolean;
}

export interface Notification {
  id: string;
  kind: NotificationKind;
  params: Record<string, string | number>;
  readAt: string | null;
  createdAt: string;
}

// ---- AI ----
export interface InterviewTurn {
  role: "assistant" | "user";
  text: string;
}

export interface SuggestedAnnouncement {
  categorySlug: string;
  title: string;
  description: string;
  whenText: string;
  mode: HelpMode[];
  urgency: Urgency;
  evidence: string;
}

export type InterviewResult =
  | { status: "continue"; question: string }
  | {
      status: "done";
      addressForm: string | null;
      announcements: SuggestedAnnouncement[];
      eventMatches: string[];
      eventProposal: { text: string; category: string | null; canLead: boolean } | null;
    }
  | { status: "support"; topic: SupportTopic; immediateDanger: boolean }; // session is closed

/** A serious topic detected outside the interview (e.g. in a custom announcement). */
export interface SupportSignal {
  topic: SupportTopic;
  immediateDanger: boolean;
}

/**
 * `POST /api/announcements/parse` → either a draft to confirm, or a serious topic
 * (then the UI shows the fixed support screen, §5.2, and no draft).
 */
export type AnnouncementParseResult =
  | { draft: SuggestedAnnouncement; followUp: string | null }
  | { draft: null; followUp: null; support: SupportSignal };

// ---- API envelope (PROJECT.md §20) ----
export type ApiError = { code: string; message: string };
export type ApiResponse<T> = { data: T } | { error: ApiError };
