import { requireOrgMember, requireUser } from "@/lib/auth";
import { org } from "@/lib/contracts";
import { handle, ok, parseId } from "@/lib/http";
import { reviewReport } from "@/lib/support/service";

type Ctx = { params: Promise<{ orgId: string; id: string }> };

export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const params = await ctx.params;
  const orgId = parseId(params.orgId);
  await requireOrgMember(user, orgId);
  return ok(org.orgReportData, await reviewReport(orgId, parseId(params.id)));
});
