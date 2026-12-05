import { requireOrgMember, requireUser } from "@/lib/auth";
import { org } from "@/lib/contracts";
import { patchOrgEvent } from "@/lib/events/service";
import { handle, ok, parseBody, parseId } from "@/lib/http";

type Ctx = { params: Promise<{ orgId: string; id: string }> };

export const PATCH = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const params = await ctx.params;
  const orgId = parseId(params.orgId);
  const id = parseId(params.id);
  await requireOrgMember(user, orgId);
  const body = await parseBody(req, org.orgEventPatchBody);
  return ok(org.orgEventData, await patchOrgEvent(orgId, id, body));
});
