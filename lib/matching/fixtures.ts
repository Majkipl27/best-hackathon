import type { Announcement, Connection, Message, Suggestion } from "@/lib/types";

/**
 * Fixture data for the Matching stubs (PROJECT.md §20 "stubs first").
 * Shapes match §21 exactly; real logic replaces these without changing the contract.
 */

const now = () => new Date();
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
const inDays = (d: number) => new Date(Date.now() + d * 86400_000).toISOString();

export const FIXTURE_IDS = {
  halina: "00000000-0000-4000-8000-000000000001",
  kuba: "00000000-0000-4000-8000-000000000002",
  annPhone: "00000000-0000-4000-8000-0000000000a1",
  annShopping: "00000000-0000-4000-8000-0000000000a2",
  suggestion: "00000000-0000-4000-8000-0000000000b1",
  connection: "00000000-0000-4000-8000-0000000000c1",
  message1: "00000000-0000-4000-8000-0000000000d1",
  message2: "00000000-0000-4000-8000-0000000000d2",
} as const;

export function fixtureAnnouncement(overrides: Partial<Announcement> = {}): Announcement {
  return {
    id: FIXTURE_IDS.annPhone,
    seniorId: FIXTURE_IDS.halina,
    seniorFirstName: "Halina",
    addressForm: "Pani Halino",
    categoryId: 4,
    title: "Pomoc z telefonem",
    description: "Chciałabym nauczyć się wysyłać zdjęcia wnuczce przez WhatsAppa.",
    whenText: "w tym tygodniu przed południem",
    startsAt: null,
    district: "Sikornik",
    distanceKm: 0.6,
    mode: ["in_person", "phone"],
    urgency: "normal",
    source: "interview",
    eventId: null,
    status: "open",
    createdAt: hoursAgo(3),
    ...overrides,
  };
}

export function fixtureAnnouncements(): Announcement[] {
  return [
    fixtureAnnouncement(),
    fixtureAnnouncement({
      id: FIXTURE_IDS.annShopping,
      categoryId: 1,
      title: "Zakupy w aptece",
      description: "Potrzebuję odebrać leki z apteki na Sikorniku.",
      whenText: "jutro rano",
      distanceKm: 1.2,
      mode: ["in_person"],
      urgency: "soon",
      source: "custom",
      createdAt: hoursAgo(1),
    }),
  ];
}

export function fixtureSuggestions(): Suggestion[] {
  return [
    {
      id: FIXTURE_IDS.suggestion,
      kind: "announcement",
      announcement: fixtureAnnouncement(),
      reasonText:
        "Pani Halina mieszka 600 m od ciebie, a ty pomagałeś już z telefonem. Masz wolne przedpołudnia.",
      reasons: ["600 m", "pomagałeś już z telefonem", "wolne przedpołudnia"],
      sentAt: hoursAgo(2),
    },
  ];
}

export function fixtureConnection(
  userId: string,
  overrides: Partial<Connection> = {},
): Connection {
  return {
    id: FIXTURE_IDS.connection,
    announcementId: FIXTURE_IDS.annPhone,
    helperId: FIXTURE_IDS.kuba,
    seniorId: userId,
    helperFirstName: "Kuba",
    seniorFirstName: "Halina",
    status: "offered",
    scheduledFor: inDays(1),
    phone: null,
    intro: "Dzień dobry, chętnie pomogę z telefonem. Mogę przyjść w czwartek o 10.",
    myConfirmation: null,
    otherConfirmation: null,
    thanks: null,
    createdAt: hoursAgo(1),
    ...overrides,
  };
}

export function fixtureMessages(connectionId: string, userId: string): Message[] {
  return [
    {
      id: FIXTURE_IDS.message1,
      connectionId,
      senderId: FIXTURE_IDS.kuba,
      body: "Dzień dobry! Pasuje czwartek o 10?",
      createdAt: hoursAgo(1),
    },
    {
      id: FIXTURE_IDS.message2,
      connectionId,
      senderId: userId,
      body: "Tak, zapraszam.",
      createdAt: now().toISOString(),
    },
  ];
}
