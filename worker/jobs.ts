/**
 * Job registry (Foundation only). Job bodies live in lib/<area>/jobs.ts and are owned by that area.
 * Jobs from PROJECT.md §21. Intervals can be shortened for the demo with WORKER_FAST=1.
 */
import { eventReminders, waitlistPromotion } from "../lib/events/jobs";
import { confirmPrompts, meetingReminders, thanksReminders } from "../lib/history/jobs";
import { buildSuggestions } from "../lib/matching/jobs";
import { supportContactEscalation } from "../lib/support/jobs";

export type Job = {
  name: string;
  everyMs: number;
  run: () => Promise<void>;
};

const MIN = 60_000;
/** Demo mode: every job runs every 30 s so effects show up during the pitch. */
const fast = process.env.WORKER_FAST === "1";
const every = (minutes: number) => (fast ? 30_000 : minutes * MIN);

export const jobs: Job[] = [
  { name: "buildSuggestions", everyMs: every(15), run: buildSuggestions },
  { name: "meetingReminders", everyMs: every(5), run: meetingReminders },
  { name: "confirmPrompts", everyMs: every(5), run: confirmPrompts },
  { name: "thanksReminders", everyMs: every(15), run: thanksReminders },
  { name: "eventReminders", everyMs: every(15), run: eventReminders },
  { name: "waitlistPromotion", everyMs: every(5), run: waitlistPromotion },
  { name: "supportContactEscalation", everyMs: every(15), run: supportContactEscalation },
];
