import { connection } from "next/server";

import { requireOrgMember, requireUser } from "@/lib/auth";
import { org } from "@/lib/contracts";
import { listOrgProposals } from "@/lib/events/service";
import { handle, ok, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ orgId: string }> };

export const GET = handle(async (req, ctx: Ctx) => {
  await connection();
  const user = await requireUser(req);
  const orgId = parseId((await ctx.params).orgId);
  await requireOrgMember(user, orgId);
  return ok(org.orgProposalsData, await listOrgProposals(orgId));
});
