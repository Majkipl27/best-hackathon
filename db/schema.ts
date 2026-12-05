/**
 * Drizzle schema (Foundation only), PROJECT.md §7. Frozen after M1: changes go through
 * a Request in STATUS.md (§22). Column names are camelCase here and snake_case in the DB
 * (`casing: "snake_case"` in drizzle.config.ts and db/index.ts).
 *
 * Relative imports only: drizzle-kit loads this file without the `@/` alias.
 */
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  point,
  primaryKey,
  real,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import {
  AGE_RANGES,
  ANNOUNCEMENT_SOURCES,
  ANNOUNCEMENT_STATUSES,
  CONFIRMATION_OUTCOMES,
  CONNECTION_STATUSES,
  HELP_MODES,
  NOTIFICATION_KINDS,
  ORG_KINDS,
  ORG_ROLES,
  PRESETS,
  PROPOSAL_STATUSES,
  SIGNUP_ROLES,
  SIGNUP_STATUSES,
  SUGGEST_FREQUENCIES,
  SUGGESTION_ACTIONS,
  SUGGESTION_KINDS,
  SUPPORT_CONTACT_STATUSES,
  SUPPORT_TOPICS,
  THEMES,
  URGENCIES,
} from "../lib/contracts/enums";

/**
 * Embedding size: 1024 for Voyage `voyage-4` (default), 384 for a local `multilingual-e5-small`.
 * Lives here because changing it needs a migration; lib/ai/embed.ts imports it.
 */
export const EMBEDDING_DIM = 1024;

const id = () => uuid().primaryKey().defaultRandom();
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();
const ts = () => timestamp({ withTimezone: true });

// ---- enums ----
export const presetEnum = pgEnum("preset", PRESETS);
export const themeEnum = pgEnum("theme", THEMES);
export const ageRangeEnum = pgEnum("age_range", AGE_RANGES);
export const helpModeEnum = pgEnum("help_mode", HELP_MODES);
export const urgencyEnum = pgEnum("urgency", URGENCIES);
export const announcementStatusEnum = pgEnum("announcement_status", ANNOUNCEMENT_STATUSES);
export const announcementSourceEnum = pgEnum("announcement_source", ANNOUNCEMENT_SOURCES);
export const connectionStatusEnum = pgEnum("connection_status", CONNECTION_STATUSES);
export const supportTopicEnum = pgEnum("support_topic", SUPPORT_TOPICS);
export const suggestFrequencyEnum = pgEnum("suggest_frequency", SUGGEST_FREQUENCIES);
export const notificationKindEnum = pgEnum("notification_kind", NOTIFICATION_KINDS);
export const suggestionKindEnum = pgEnum("suggestion_kind", SUGGESTION_KINDS);
export const suggestionActionEnum = pgEnum("suggestion_action", SUGGESTION_ACTIONS);
export const confirmationOutcomeEnum = pgEnum("confirmation_outcome", CONFIRMATION_OUTCOMES);
export const signupRoleEnum = pgEnum("signup_role", SIGNUP_ROLES);
export const signupStatusEnum = pgEnum("signup_status", SIGNUP_STATUSES);
export const proposalStatusEnum = pgEnum("proposal_status", PROPOSAL_STATUSES);
export const orgKindEnum = pgEnum("org_kind", ORG_KINDS);
export const orgRoleEnum = pgEnum("org_role", ORG_ROLES);
export const supportContactStatusEnum = pgEnum("support_contact_status", SUPPORT_CONTACT_STATUSES);

// ---- people & auth ----

/**
 * One row per user; `id` is the user id used everywhere (sessions, announcements, …).
 * This is also Better Auth's `user` table (lib/auth/better-auth.ts maps its fields):
 * name → firstName, image → avatarUrl, phoneNumber → phoneHash, phoneNumberVerified → phoneVerified.
 */
export const profiles = pgTable("profiles", {
  id: id(),
  firstName: text().notNull().default(""),
  avatarUrl: text(),
  district: text().notNull().default(""),
  city: text().notNull().default("Gliwice"),
  /** Fuzzed ~500 m around the district centre. x = longitude, y = latitude. */
  geo: point({ mode: "xy" }),
  isSenior: boolean().notNull().default(false),
  canHelp: boolean().notNull().default(false),
  ageRange: ageRangeEnum(),
  preset: presetEnum().notNull().default("standard"),
  theme: themeEnum().notNull().default("light"),
  fontScale: smallint().notNull().default(1),
  voiceMode: boolean().notNull().default(false),
  addressForm: text(),
  /**
   * HMAC-SHA256 of the E.164 phone number (lib/crypto). One phone = one account.
   * Better Auth's phone plugin stores its "phoneNumber" here: we hand it the HMAC, never the number.
   */
  phoneHash: text().notNull().unique(),
  /** AES-256-GCM of the E.164 phone number; decrypted only for the other side of a connection, after this person shared it. */
  phoneEnc: text(),
  phoneVerified: boolean().notNull().default(false),
  onboardingDone: boolean().notNull().default(false),
  /** Better Auth requires an e-mail; ours is a placeholder derived from phone_hash (no e-mail sign-in). */
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  createdAt: createdAt(),
  updatedAt: ts().notNull().defaultNow(),
});

/** Better Auth sessions (cookie `better-auth.session_token`, signed with BETTER_AUTH_SECRET). */
export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    token: text().notNull().unique(),
    userId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    expiresAt: ts().notNull(),
    ipAddress: text(),
    userAgent: text(),
    createdAt: createdAt(),
    updatedAt: ts().notNull().defaultNow(),
  },
  (t) => [index().on(t.userId)],
);

/** Better Auth accounts (unused with phone-only sign-in, required by Better Auth). */
export const accounts = pgTable(
  "accounts",
  {
    id: id(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: ts(),
    refreshTokenExpiresAt: ts(),
    scope: text(),
    password: text(),
    createdAt: createdAt(),
    updatedAt: ts().notNull().defaultNow(),
  },
  (t) => [index().on(t.userId)],
);

/** Better Auth verification values (OTP bookkeeping). */
export const verifications = pgTable(
  "verifications",
  {
    id: id(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: ts().notNull(),
    createdAt: createdAt(),
    updatedAt: ts().notNull().defaultNow(),
  },
  (t) => [index().on(t.identifier)],
);

export type Availability = {
  morning: boolean;
  afternoon: boolean;
  evening: boolean;
  weekend: boolean;
};

export const volunteerSettings = pgTable("volunteer_settings", {
  userId: uuid()
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  /** help_categories ids */
  categories: integer().array().notNull().default([]),
  availability: jsonb()
    .$type<Availability>()
    .notNull()
    .default({ morning: true, afternoon: true, evening: false, weekend: false }),
  maxDistanceKm: real().notNull().default(3),
  suggestFrequency: suggestFrequencyEnum().notNull().default("daily"),
  acceptsUrgent: boolean().notNull().default(false),
  acceptsPhoneHelp: boolean().notNull().default(true),
});

// ---- organizations ----

export type WorkingHours = Partial<
  Record<"mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun", [string, string] | null>
>;

/** Onboarded in person by our team (no self sign-up); seeded in the MVP. */
export const organizations = pgTable("organizations", {
  id: id(),
  name: text().notNull(),
  kind: orgKindEnum().notNull(),
  city: text().notNull().default("Gliwice"),
  /** Crisis topics this org is competent to handle (set at onboarding). */
  supportTopics: supportTopicEnum().array().notNull().default([]),
  contactPerson: text(),
  contactPhone: text(),
  responseHours: smallint().notNull().default(24),
  /** e.g. { mon: ["09:00", "17:00"], sat: null } */
  workingHours: jsonb().$type<WorkingHours>(),
  dpaSignedAt: ts(),
  onboardedBy: text(),
  onboardedAt: ts(),
  createdAt: createdAt(),
});

export const orgMembers = pgTable(
  "org_members",
  {
    orgId: uuid()
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: orgRoleEnum().notNull().default("member"),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.userId] }), index().on(t.userId)],
);

// ---- help ----

export const helpCategories = pgTable("help_categories", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  namePl: text().notNull(),
  /** Lucide icon name, e.g. "shopping-basket" */
  icon: text().notNull(),
});

export type StoredInterviewTurn = { role: "assistant" | "user"; text: string };

/** Senior AI interview. Crisis parts are never stored (PROJECT.md §5.2). */
export const interviewSessions = pgTable(
  "interview_sessions",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    /** 'open' while the interview runs; 'done' after suggestions; 'support' = closed, no more model calls. */
    status: text().$type<"open" | "done" | "support">().notNull().default("open"),
    transcript: jsonb().$type<StoredInterviewTurn[]>().notNull().default([]),
    suggestions: jsonb().$type<unknown>(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.userId)],
);

export const announcements = pgTable(
  "announcements",
  {
    id: id(),
    seniorId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    categoryId: integer()
      .notNull()
      .references(() => helpCategories.id),
    title: text().notNull(),
    description: text().notNull().default(""),
    whenText: text().notNull().default(""),
    startsAt: ts(),
    district: text().notNull().default(""),
    mode: helpModeEnum().array().notNull().default(["in_person"]),
    urgency: urgencyEnum().notNull().default("normal"),
    source: announcementSourceEnum().notNull(),
    eventId: uuid().references((): AnyPgColumn => events.id, { onDelete: "set null" }),
    status: announcementStatusEnum().notNull().default("open"),
    embedding: vector({ dimensions: EMBEDDING_DIM }),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.status, t.createdAt),
    index().on(t.seniorId),
    index("announcements_embedding_hnsw").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ],
);

/** One row per suggestion sent; enforces frequency limits and "never the same one twice". */
export const suggestions = pgTable(
  "suggestions",
  {
    id: id(),
    volunteerId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    kind: suggestionKindEnum().notNull(),
    announcementId: uuid().references(() => announcements.id, { onDelete: "cascade" }),
    eventId: uuid().references((): AnyPgColumn => events.id, { onDelete: "cascade" }),
    score: doublePrecision().notNull(),
    /** Short reason fragments, e.g. ["600 m", "pomagałeś już z telefonem"] */
    reasons: jsonb().$type<string[]>().notNull().default([]),
    /** One friendly sentence built from `reasons` (Haiku or template). */
    text: text().notNull(),
    sentAt: createdAt(),
    seenAt: ts(),
    acted: suggestionActionEnum(),
  },
  (t) => [
    index().on(t.volunteerId, t.sentAt),
    uniqueIndex().on(t.volunteerId, t.announcementId),
    uniqueIndex().on(t.volunteerId, t.eventId),
  ],
);

export const connections = pgTable(
  "connections",
  {
    id: id(),
    announcementId: uuid()
      .notNull()
      .references(() => announcements.id, { onDelete: "cascade" }),
    helperId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    seniorId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    status: connectionStatusEnum().notNull().default("offered"),
    scheduledFor: ts(),
    /** Each side shares its own number with its own tap (§5.4, R5); never one tap for both. */
    helperPhoneShared: boolean().notNull().default(false),
    seniorPhoneShared: boolean().notNull().default(false),
    intro: text(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex().on(t.announcementId, t.helperId),
    index().on(t.helperId),
    index().on(t.seniorId),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: id(),
    connectionId: uuid()
      .notNull()
      .references(() => connections.id, { onDelete: "cascade" }),
    senderId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    body: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.connectionId, t.createdAt)],
);

export const confirmations = pgTable(
  "confirmations",
  {
    connectionId: uuid()
      .notNull()
      .references(() => connections.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    outcome: confirmationOutcomeEnum().notNull(),
    note: text(),
    durationMinutes: smallint(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.connectionId, t.userId] })],
);

export const thanks = pgTable("thanks", {
  id: id(),
  connectionId: uuid()
    .notNull()
    .unique()
    .references(() => connections.id, { onDelete: "cascade" }),
  fromId: uuid()
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  toId: uuid()
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  message: text().notNull().default(""),
  createdAt: createdAt(),
});

// ---- events ----

export type Accessibility = {
  wheelchair?: boolean;
  toilet?: boolean;
  quietRoom?: boolean;
  notes?: string;
};

export const events = pgTable(
  "events",
  {
    id: id(),
    orgId: uuid()
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    createdBy: uuid().references(() => profiles.id, { onDelete: "set null" }),
    title: text().notNull(),
    description: text().notNull().default(""),
    placeName: text().notNull(),
    address: text().notNull(),
    /** Venue location for distances ("400 m od Pani"). x = longitude, y = latitude. */
    geo: point({ mode: "xy" }),
    startsAt: ts().notNull(),
    endsAt: ts().notNull(),
    capacity: integer(),
    category: text().notNull(),
    accessibility: jsonb().$type<Accessibility>().notNull().default({}),
    isFree: boolean().notNull().default(true),
    seniorsTeach: boolean().notNull().default(false),
    volunteersNeeded: smallint().notNull().default(0),
    fromProposalId: uuid().references((): AnyPgColumn => eventProposals.id, {
      onDelete: "set null",
    }),
    embedding: vector({ dimensions: EMBEDDING_DIM }),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.startsAt),
    index().on(t.orgId),
    index("events_embedding_hnsw").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ],
);

/** One sign-up per user per event. */
export const eventSignups = pgTable(
  "event_signups",
  {
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: signupRoleEnum().notNull().default("participant"),
    status: signupStatusEnum().notNull().default("going"),
    needsCompanion: boolean().notNull().default(false),
    companionAnnouncementId: uuid().references(() => announcements.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.eventId, t.userId] }), index().on(t.userId)],
);

export const eventProposals = pgTable(
  "event_proposals",
  {
    id: id(),
    seniorId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    text: text().notNull(),
    category: text(),
    canLead: boolean().notNull().default(false),
    status: proposalStatusEnum().notNull().default("new"),
    orgId: uuid().references(() => organizations.id, { onDelete: "set null" }),
    eventId: uuid().references((): AnyPgColumn => events.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.seniorId)],
);

// ---- support (crisis flow, PROJECT.md §5.2 / §10) ----

/** Seeded from a checked list, never AI-generated. topic 'all' = shown for every topic. */
export const supportResources = pgTable("support_resources", {
  id: id(),
  topic: text().$type<(typeof SUPPORT_TOPICS)[number] | "all">().notNull(),
  name: text().notNull(),
  phone: text().notNull(),
  hoursText: text().notNull(),
  is247: boolean().notNull().default(false),
  url: text(),
  /** Lower = shown first within its group. */
  sortOrder: smallint().notNull().default(100),
  verifiedAt: ts(),
});

/** Created only after the senior's „Tak". No transcript, ever. */
export const supportContacts = pgTable(
  "support_contacts",
  {
    id: id(),
    seniorId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    topic: supportTopicEnum().notNull(),
    orgId: uuid()
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    consentAt: ts().notNull().defaultNow(),
    dueAt: ts().notNull(),
    remindedAt: ts(),
    escalatedAt: ts(),
    status: supportContactStatusEnum().notNull().default("new"),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.status, t.dueAt)],
);

// ---- notifications & safety ----

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    kind: notificationKindEnum().notNull(),
    /** `params` in the API; the UI turns { kind, params } into Polish text (lib/copy/pl.ts). */
    payload: jsonb().$type<Record<string, string | number>>().notNull().default({}),
    readAt: ts(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.userId, t.createdAt)],
);

export const reports = pgTable("reports", {
  id: id(),
  reporterId: uuid()
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  targetId: uuid()
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  connectionId: uuid().references(() => connections.id, { onDelete: "set null" }),
  eventId: uuid().references(() => events.id, { onDelete: "set null" }),
  reason: text().notNull(),
  /** Set when an org member (city coordinator) marked the report as handled. */
  reviewedAt: ts(),
  createdAt: createdAt(),
});

export const blocks = pgTable(
  "blocks",
  {
    blockerId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    blockedId: uuid()
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.blockerId, t.blockedId] }), index().on(t.blockedId)],
);
