/**
 * Format of db/seed-data/*.json (files owned by Pitch & data, runner owned by Foundation).
 * Every file is optional. Rows reference each other by readable `key`s ("halina", "biblioteka"),
 * the runner turns each key into a stable UUID. Dates are relative to the moment of seeding,
 * so the demo always has events "in the next 2 weeks": `day: 0` = today, `-7` = a week ago.
 *
 * Validate without touching the DB: `pnpm db:seed --check`.
 */
import { z } from "zod";

import {
  AGE_RANGES,
  ANNOUNCEMENT_SOURCES,
  ANNOUNCEMENT_STATUSES,
  CONNECTION_STATUSES,
  HELP_MODES,
  ORG_KINDS,
  ORG_ROLES,
  PRESETS,
  PROPOSAL_STATUSES,
  SIGNUP_ROLES,
  SIGNUP_STATUSES,
  SUGGEST_FREQUENCIES,
  SUPPORT_TOPICS,
  THEMES,
  URGENCIES,
} from "../../lib/contracts/enums";

const key = z.string().regex(/^[a-z0-9_-]+$/, "use lowercase letters, digits, _ or -");
/** "HH:MM", 24 h, local time (Europe/Warsaw). */
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
/** Days from the moment of seeding: 0 = today, 1 = tomorrow, -7 = a week ago. */
const day = z.int().min(-365).max(365);

export const categoriesFile = z.array(
  z.object({
    slug: key,
    namePl: z.string().min(1),
    /** Lucide icon name in kebab-case, e.g. "shopping-basket". */
    icon: z.string().min(1),
  }),
);

export const peopleFile = z.array(
  z.object({
    key,
    /** Demo login. Any Polish format, e.g. "600 000 001". Must be unique. */
    phone: z.string(),
    firstName: z.string().min(1),
    district: z.string().min(1),
    ageRange: z.enum(AGE_RANGES).nullable().default(null),
    isSenior: z.boolean().default(false),
    canHelp: z.boolean().default(false),
    preset: z.enum(PRESETS).default("standard"),
    theme: z.enum(THEMES).default("light"),
    fontScale: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
    voiceMode: z.boolean().default(false),
    /** e.g. "Pani Halino" */
    addressForm: z.string().nullable().default(null),
    onboardingDone: z.boolean().default(true),
    /** Only for people who help. */
    volunteer: z
      .object({
        /** help category slugs */
        categories: z.array(key).default([]),
        availability: z
          .object({
            morning: z.boolean(),
            afternoon: z.boolean(),
            evening: z.boolean(),
            weekend: z.boolean(),
          })
          .default({ morning: true, afternoon: true, evening: false, weekend: false }),
        maxDistanceKm: z.number().positive().default(3),
        suggestFrequency: z.enum(SUGGEST_FREQUENCIES).default("daily"),
        acceptsUrgent: z.boolean().default(false),
        acceptsPhoneHelp: z.boolean().default(true),
      })
      .optional(),
  }),
);

export const organizationsFile = z.array(
  z.object({
    key,
    name: z.string().min(1),
    kind: z.enum(ORG_KINDS),
    supportTopics: z.array(z.enum(SUPPORT_TOPICS)).default([]),
    contactPerson: z.string().nullable().default(null),
    contactPhone: z.string().nullable().default(null),
    responseHours: z.int().positive().default(24),
    /** e.g. { "mon": ["09:00", "17:00"], "sat": null } */
    workingHours: z
      .partialRecord(
        z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]),
        z.tuple([time, time]).nullable(),
      )
      .nullable()
      .default(null),
    /** people keys */
    members: z
      .array(z.object({ person: key, role: z.enum(ORG_ROLES).default("member") }))
      .default([]),
  }),
);

export const eventsFile = z.array(
  z.object({
    key,
    org: key,
    createdBy: key.optional(),
    title: z.string().min(1),
    description: z.string().default(""),
    placeName: z.string().min(1),
    address: z.string().min(1),
    /** Used to place the venue; the city centre when unknown. */
    district: z.string().default("Śródmieście"),
    day,
    time,
    durationMinutes: z.int().positive().default(90),
    capacity: z.int().positive().nullable().default(null),
    category: z.string().min(1),
    accessibility: z
      .object({
        wheelchair: z.boolean().optional(),
        toilet: z.boolean().optional(),
        quietRoom: z.boolean().optional(),
        notes: z.string().optional(),
      })
      .default({}),
    isFree: z.boolean().default(true),
    seniorsTeach: z.boolean().default(false),
    volunteersNeeded: z.int().min(0).default(0),
    signups: z
      .array(
        z.object({
          person: key,
          role: z.enum(SIGNUP_ROLES).default("participant"),
          status: z.enum(SIGNUP_STATUSES).default("going"),
          needsCompanion: z.boolean().default(false),
        }),
      )
      .default([]),
  }),
);

export const announcementsFile = z.array(
  z.object({
    key,
    senior: key,
    /** help category slug */
    category: key,
    title: z.string().min(1),
    description: z.string().default(""),
    whenText: z.string().default(""),
    /** Optional exact start: both day and time. */
    day: day.optional(),
    time: time.optional(),
    mode: z.array(z.enum(HELP_MODES)).min(1).default(["in_person"]),
    urgency: z.enum(URGENCIES).default("normal"),
    source: z.enum(ANNOUNCEMENT_SOURCES).default("custom"),
    /** event key, for source "event_companion" */
    event: key.optional(),
    status: z.enum(ANNOUNCEMENT_STATUSES).default("open"),
    /** Defaults to the senior's district. */
    district: z.string().optional(),
    /** How long ago it was posted (for ordering). */
    createdDaysAgo: z.number().min(0).default(0),
  }),
);

export const connectionsFile = z.array(
  z.object({
    key,
    announcement: key,
    helper: key,
    status: z.enum(CONNECTION_STATUSES).default("offered"),
    day: day.optional(),
    time: time.optional(),
    /** Both people shared their numbers (→ helper_phone_shared and senior_phone_shared). */
    phoneShared: z.boolean().default(false),
    intro: z.string().nullable().default(null),
    createdDaysAgo: z.number().min(0).default(0),
    messages: z
      .array(
        z.object({ from: key, body: z.string().min(1), minutesAgo: z.number().min(0).default(0) }),
      )
      .default([]),
    confirmations: z
      .array(
        z.object({
          person: key,
          outcome: z.enum(["ok", "problem"]),
          note: z.string().nullable().default(null),
          durationMinutes: z.int().positive().nullable().default(null),
        }),
      )
      .default([]),
    /** From the senior to the helper; needs both confirmations "ok". */
    thanks: z
      .object({ message: z.string().default(""), daysAgo: z.number().min(0).default(0) })
      .optional(),
  }),
);

export const eventProposalsFile = z.array(
  z.object({
    key,
    senior: key,
    text: z.string().min(1),
    category: z.string().nullable().default(null),
    canLead: z.boolean().default(false),
    status: z.enum(PROPOSAL_STATUSES).default("new"),
    org: key.optional(),
    event: key.optional(),
    createdDaysAgo: z.number().min(0).default(0),
  }),
);

export const supportResourcesFile = z.array(
  z.object({
    key,
    topic: z.union([z.enum(SUPPORT_TOPICS), z.literal("all")]),
    name: z.string().min(1),
    phone: z.string().min(1),
    hoursText: z.string().min(1),
    is247: z.boolean().default(false),
    url: z.string().nullable().default(null),
    sortOrder: z.int().default(100),
    /** ISO date when someone checked the number, e.g. "2026-12-05". */
    verifiedAt: z.string().nullable().default(null),
  }),
);

/** File name → schema. Loaded in this order. */
export const SEED_FILES = {
  "categories.json": categoriesFile,
  "people.json": peopleFile,
  "organizations.json": organizationsFile,
  "events.json": eventsFile,
  "announcements.json": announcementsFile,
  "connections.json": connectionsFile,
  "event-proposals.json": eventProposalsFile,
  "support-resources.json": supportResourcesFile,
} as const;

export type SeedData = { [F in keyof typeof SEED_FILES]: z.output<(typeof SEED_FILES)[F]> };
