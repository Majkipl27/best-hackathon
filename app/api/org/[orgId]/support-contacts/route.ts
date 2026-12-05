import { connection } from "next/server";

import { requireOrgMember, requireUser } from "@/lib/auth";
import { org } from "@/lib/contracts";
import { handle, ok, parseId } from "@/lib/http";
import { listOrgContacts } from "@/lib/support/service";

type Ctx = { params: Promise<{ orgId: string }> };

export const GET = handle(async (req, ctx: Ctx) => {
  await connection();
  const user = await requireUser(req);
  const orgId = parseId((await ctx.params).orgId);
  await requireOrgMember(user, orgId);
  return ok(org.orgSupportContactsData, await listOrgContacts(orgId));
});
