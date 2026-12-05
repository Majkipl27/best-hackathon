/**
 * Connection follow-up jobs (owner: Events & history). Registered in worker/jobs.ts by Foundation.
 * Stubs until Events & history implements them (PROJECT.md §10).
 */

/** 2 h before a scheduled help → 'meeting_reminder' to both people. */
export async function meetingReminders(): Promise<void> {
  // TODO(EVT)
}

/** 1 h after scheduled_for → 'confirm_prompt' to both people. */
export async function confirmPrompts(): Promise<void> {
  // TODO(EVT)
}

/** One gentle „Dziękuję" reminder 24 h after both confirmed → 'thanks_reminder'. */
export async function thanksReminders(): Promise<void> {
  // TODO(EVT)
}
