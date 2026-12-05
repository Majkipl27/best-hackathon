import "server-only";

import type { SupportResource, SupportTopic } from "@/lib/types";

import { isWorkingTime, responseDeadline } from "./hours";
import * as q from "./queries";

/**
 * Support (PROJECT.md §5.2, §10): the verified helpline list (seeded, never AI-generated) and
 * call-back requests to a partner foundation competent for the topic. Never routed to
 * volunteers; no transcript is ever stored or passed on.
 */

/** Helplines for a topic (+ the 'all' ones). Outside office hours the 24/7 lines come first. */
export async function listSupportResources(
  topic?: SupportTopic,
  now = new Date(),
): Promise<SupportResource[]> {
  const rows = await q.listResources(topic);
  const sorted = isWorkingTime(now)
    ? rows
    : [...rows.filter((r) => r.is247), ...rows.filter((r) => !r.is247)];
  return sorted.map((r) => ({
    id: r.id,
    topic: r.topic,
    name: r.name,
    phone: r.phone,
    hoursText: r.hoursText,
    is247: r.is247,
  }));
}

/**
 * Read-only: would „Tak” on the support screen reach a foundation? Same city and topic rules
 * as `requestSupportContact`, but creates nothing. Lets the screen skip the call-back question
 * when no competent foundation exists (it then shows only the „Nie chcesz czekać?” list).
 */
export async function callbackAvailable(city: string, topic: SupportTopic): Promise<boolean> {
  const orgs = await q.orgsForTopic(topic, city || "Gliwice");
  return orgs.length > 0;
}

export type SupportContactResult = { expectedBy: string; orgName: string } | { noOrg: true };

/**
 * „Tak” on the fixed support screen → a call-back request to the least busy foundation whose
 * `support_topics` include the topic. `expectedBy` = its agreed response time counted in its
 * working hours. No competent foundation → `{ noOrg: true }` (the screen shows only the
 * „Nie chcesz czekać?” list). Asking again while one is open returns the open one.
 */
export async function requestSupportContact(
  senior: { id: string; city: string },
  topic: SupportTopic,
): Promise<SupportContactResult> {
  const existing = await q.openContact(senior.id, topic);
  if (existing) {
    const org = await q.getOrg(existing.orgId);
    if (org) return { expectedBy: existing.dueAt.toISOString(), orgName: org.name };
  }
  const [org] = await q.orgsForTopic(topic, senior.city || "Gliwice");
  if (!org) return { noOrg: true };
  const now = new Date();
  const dueAt = responseDeadline(now, org.responseHours, org.workingHours);
  await q.insertContact({ seniorId: senior.id, topic, orgId: org.id, consentAt: now, dueAt });
  return { expectedBy: dueAt.toISOString(), orgName: org.name };
}
