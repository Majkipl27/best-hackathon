import "server-only";

import { decrypt } from "@/lib/crypto";
import { notFound } from "@/lib/http";
import type { OrgSupportContact, ReportItem, SupportResource, SupportTopic } from "@/lib/types";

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
  // A line seeded for several topics shows once (the first by sort order): /pomoc lists all.
  const seen = new Set<string>();
  const rows = (await q.listResources(topic)).filter((r) => {
    const key = r.phone.replace(/\D/g, "");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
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

// ---- organization panel: call-back requests and reports (§10, M7) ----

const iso = (d: Date | null) => (d ? d.toISOString() : null);

function toOrgContact(
  row: NonNullable<Awaited<ReturnType<typeof q.getContact>>>,
): OrgSupportContact {
  let phone: string | null = null;
  if (row.phoneEnc) {
    try {
      phone = decrypt(row.phoneEnc);
    } catch {
      phone = null;
    }
  }
  return {
    id: row.id,
    topic: row.topic,
    firstName: row.firstName,
    phone,
    consentAt: row.consentAt.toISOString(),
    dueAt: row.dueAt.toISOString(),
    status: row.status,
    remindedAt: iso(row.remindedAt),
    escalatedAt: iso(row.escalatedAt),
  };
}

/**
 * Call-back requests for the org: first name, phone and topic only (§5.2), never a transcript.
 * A `city` org (the coordinator) also sees every escalated request.
 */
export async function listOrgContacts(orgId: string): Promise<OrgSupportContact[]> {
  const org = await q.getOrg(orgId);
  if (!org) throw notFound();
  return (await q.listContactsForOrg(orgId, org.kind === "city")).map(toOrgContact);
}

/** „Skontaktowano” / „Zamknięte”. The org that got the request, or the coordinator once escalated. */
export async function setOrgContactStatus(
  orgId: string,
  id: string,
  status: "contacted" | "closed",
): Promise<OrgSupportContact> {
  const [org, row] = await Promise.all([q.getOrg(orgId), q.getContact(id)]);
  if (!org || !row) throw notFound();
  const allowed = row.orgId === orgId || (org.kind === "city" && row.escalatedAt != null);
  if (!allowed) throw notFound();
  await q.setContactStatus(id, status);
  return toOrgContact((await q.getContact(id))!);
}

function toReport(row: NonNullable<Awaited<ReturnType<typeof q.getReport>>>): ReportItem {
  return {
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    reason: row.reason,
    reporterFirstName: row.reporterFirstName,
    targetFirstName: row.targetFirstName,
    targetId: row.targetId,
    connectionId: row.connectionId,
    eventId: row.eventId,
    eventTitle: row.eventTitle,
    reviewedAt: iso(row.reviewedAt),
  };
}

/** City coordinator: every report. Other orgs: only reports about their own events. */
export async function listOrgReports(orgId: string): Promise<ReportItem[]> {
  const org = await q.getOrg(orgId);
  if (!org) throw notFound();
  return (await q.listReports(org.kind === "city" ? null : orgId)).map(toReport);
}

export async function reviewReport(orgId: string, id: string): Promise<ReportItem> {
  const [org, row] = await Promise.all([q.getOrg(orgId), q.getReport(id)]);
  if (!org || !row) throw notFound();
  if (org.kind !== "city" && row.eventOrgId !== orgId) throw notFound();
  if (!row.reviewedAt) await q.markReportReviewed(id);
  return toReport((await q.getReport(id))!);
}
