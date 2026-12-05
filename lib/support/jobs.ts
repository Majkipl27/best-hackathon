/**
 * Support contact job (owner: Events & history). Registered in worker/jobs.ts by Foundation.
 * No lib/auth imports here: the worker runs outside Next.
 */
import { notifyMany } from "@/lib/notifications/service";

import { responseDeadline } from "./hours";
import * as q from "./queries";

/**
 * Past due_at and the foundation hasn't marked „Skontaktowano” → 'support_contact_reminder' to
 * its members (once). One more working day without contact → escalation to the city
 * coordinator (members of 'city' organizations), same kind with `escalated: 1`.
 * Params never carry the senior's name or phone: the org panel shows those to the org only.
 */
export async function supportContactEscalation(): Promise<void> {
  const now = new Date();

  const overdue = await q.overdueUnreminded(now);
  if (overdue.length > 0) {
    const members = await q.memberIds([...new Set(overdue.map((c) => c.orgId))]);
    await notifyMany(
      overdue.flatMap((c) =>
        members
          .filter((m) => m.orgId === c.orgId)
          .map((m) => ({
            userId: m.userId,
            kind: "support_contact_reminder" as const,
            params: { contactId: c.id, topic: c.topic, dueAt: c.dueAt.toISOString() },
          })),
      ),
    );
    for (const c of overdue) await q.markContact(c.id, { remindedAt: now });
  }

  const reminded = await q.remindedUnescalated();
  const toEscalate = [];
  for (const c of reminded) {
    const org = await q.getOrg(c.orgId);
    if (responseDeadline(c.dueAt, 24, org?.workingHours) <= now) toEscalate.push({ c, org });
  }
  if (toEscalate.length === 0) return;
  const coordinators = await q.cityCoordinatorIds();
  if (coordinators.length === 0) {
    console.warn(`[support] ${toEscalate.length} contact(s) to escalate, but no city coordinator`);
  }
  await notifyMany(
    toEscalate.flatMap(({ c, org }) =>
      coordinators.map((userId) => ({
        userId,
        kind: "support_contact_reminder" as const,
        params: { contactId: c.id, topic: c.topic, orgName: org?.name ?? "", escalated: 1 },
      })),
    ),
  );
  for (const { c } of toEscalate) await q.markContact(c.id, { escalatedAt: now });
}
