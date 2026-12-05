import { requireOrgMember, requireUser } from "@/lib/auth";
import { org } from "@/lib/contracts";
import { declineProposal } from "@/lib/events/service";
import { handle, ok, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ orgId: string; id: string }> };

export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const params = await ctx.params;
  const orgId = parseId(params.orgId);
  await requireOrgMember(user, orgId);
  return ok(org.orgProposalData, await declineProposal(orgId, parseId(params.id)));
});
