/**
 * Job registry (Foundation only). Job bodies live in lib/<area>/jobs.ts.
 * PROJECT.md §21 lists the jobs: buildSuggestions (every 15 min), meetingReminders,
 * confirmPrompts, thanksReminders, eventReminders, waitlistPromotion,
 * supportContactEscalation (every 5–15 min). They are registered in M1.
 */
export type Job = {
  name: string;
  everyMs: number;
  run: () => Promise<void>;
};

export const jobs: Job[] = [];
