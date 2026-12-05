/**
 * Event jobs (owner: Events & history). Registered in worker/jobs.ts by Foundation.
 * Stubs until Events & history implements them (PROJECT.md §10).
 */

/** The day before an event → 'event_reminder' to everyone going. */
export async function eventReminders(): Promise<void> {
  // TODO(EVT)
}

/** A freed spot → first on the waitlist goes to 'going' + 'event_waitlist_promoted'. */
export async function waitlistPromotion(): Promise<void> {
  // TODO(EVT)
}
