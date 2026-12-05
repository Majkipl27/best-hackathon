import type { Connection, EventItem, EventProposal, History, SupportResource } from "@/lib/types";

/**
 * Stub data for the Events & history routes (PROJECT.md §20 "stubs first").
 * Shapes match §21 exactly; real logic replaces these without changing the contract.
 */

const day = (n: number, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const ORG_LIBRARY = "00000000-0000-4000-8000-0000000000a1";
const ORG_FOUNDATION = "00000000-0000-4000-8000-0000000000a2";

export const fixtureEvents: EventItem[] = [
  {
    id: "00000000-0000-4000-8000-0000000000e1",
    orgId: ORG_LIBRARY,
    orgName: "Miejska Biblioteka Publiczna w Gliwicach",
    title: "Bingo w bibliotece",
    description: "Wspólna gra w bingo przy herbacie. Karty i długopisy na miejscu.",
    placeName: "Biblioteka Centralna",
    address: "ul. Kościuszki 17, Gliwice",
    startsAt: day(2, 11),
    endsAt: day(2, 13),
    capacity: 20,
    spotsLeft: 6,
    category: "spotkanie",
    accessibility: { wheelchair: true, toilet: true },
    isFree: true,
    seniorsTeach: false,
    volunteersNeeded: 2,
    mySignup: null,
  },
  {
    id: "00000000-0000-4000-8000-0000000000e2",
    orgId: ORG_FOUNDATION,
    orgName: "Fundacja Sąsiedzka",
    title: "Seniorzy uczą: szydełkowanie",
    description: "Pani Krystyna pokaże podstawy szydełkowania. Włóczka dla każdego.",
    placeName: "Klub Seniora „Pod Lipami”",
    address: "ul. Zwycięstwa 2, Gliwice",
    startsAt: day(9, 16),
    endsAt: day(9, 18),
    capacity: 12,
    spotsLeft: 0,
    category: "warsztaty",
    accessibility: { wheelchair: false, toilet: true, notes: "Wejście po trzech schodkach." },
    isFree: true,
    seniorsTeach: true,
    volunteersNeeded: 1,
    mySignup: { role: "participant", status: "waitlist", needsCompanion: false },
  },
];

export const fixtureProposals: EventProposal[] = [
  {
    id: "00000000-0000-4000-8000-0000000000f1",
    text: "Klub książki raz w miesiącu, najlepiej w bibliotece.",
    category: "spotkanie",
    canLead: false,
    status: "new",
    createdAt: day(-1),
  },
];

export const fixtureHistory: History = {
  totals: { helps: 2, minutes: 150, eventsHelped: 1 },
  entries: [
    {
      kind: "help",
      date: day(-3),
      categoryId: 4,
      title: "Ustawienie telefonu",
      durationMinutes: 60,
      thanks: "Dziękuję, Kubo! Teraz sama dzwonię do wnuczki.",
    },
    {
      kind: "event_helper",
      date: day(-7),
      categoryId: null,
      title: "Bingo w bibliotece",
      durationMinutes: null,
      thanks: null,
    },
    {
      kind: "help",
      date: day(-12),
      categoryId: 1,
      title: "Zakupy w aptece",
      durationMinutes: 90,
      thanks: null,
    },
  ],
};

export const fixtureSupportResources: SupportResource[] = [
  {
    id: "00000000-0000-4000-8000-0000000000c1",
    topic: "all",
    name: "Numer alarmowy",
    phone: "112",
    hoursText: "Całą dobę",
    is247: true,
  },
  {
    id: "00000000-0000-4000-8000-0000000000c2",
    topic: "kryzys",
    name: "Centrum Wsparcia dla Osób Dorosłych w Kryzysie Psychicznym",
    phone: "800 70 2222",
    hoursText: "Całą dobę",
    is247: true,
  },
  {
    id: "00000000-0000-4000-8000-0000000000c3",
    topic: "przemoc",
    name: "Niebieska Linia",
    phone: "800 120 002",
    hoursText: "Całą dobę",
    is247: true,
  },
];

export function fixtureConnection(id: string): Connection {
  return {
    id,
    announcementId: "00000000-0000-4000-8000-0000000000b1",
    helperId: "00000000-0000-4000-8000-0000000000d2",
    seniorId: "00000000-0000-4000-8000-0000000000d1",
    helperFirstName: "Kuba",
    seniorFirstName: "Halina",
    status: "done",
    scheduledFor: day(-1),
    phone: null,
    intro: "Dzień dobry, chętnie pomogę z telefonem.",
    myConfirmation: "ok",
    otherConfirmation: "ok",
    thanks: null,
    createdAt: day(-2),
  };
}
