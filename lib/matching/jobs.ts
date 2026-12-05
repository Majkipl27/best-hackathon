/**
 * Matching worker jobs (owner: Matching). Registered in worker/jobs.ts by Foundation.
 * Stub until Matching implements it (PROJECT.md §9).
 */

/** Every 15 min: build suggestion batches within each volunteer's limits. */
export async function buildSuggestions(): Promise<void> {
  // TODO(MATCH): score open announcements and events, insert suggestions, notify('suggestion_new').
}
