import { connection } from "next/server";

import { requireOrgMember, requireUser } from "@/lib/auth";
import { org } from "@/lib/contracts";
import { createOrgEvent, listOrgEvents } from "@/lib/events/service";
import { handle, ok, parseBody, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ orgId: string }> };

export const GET = handle(async (req, ctx: Ctx) => {
  await connection();
  const user = await requireUser(req);
  const orgId = parseId((await ctx.params).orgId);
  await requireOrgMember(user, orgId);
  return ok(org.orgEventsData, await listOrgEvents(orgId));
});

/** New event; with `fromProposalId` it turns a senior's proposal into this event. */
export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const orgId = parseId((await ctx.params).orgId);
  await requireOrgMember(user, orgId);
  const body = await parseBody(req, org.orgEventCreateBody);
  return ok(org.orgEventData, await createOrgEvent(user.id, orgId, body), { status: 201 });
});
