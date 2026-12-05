import { requireOrgMember, requireUser } from "@/lib/auth";
import { org } from "@/lib/contracts";
import { handle, ok, parseBody, parseId } from "@/lib/http";
import { setOrgContactStatus } from "@/lib/support/service";

type Ctx = { params: Promise<{ orgId: string; id: string }> };

/** „Skontaktowano” / „Zamknięte”. */
export const POST = handle(async (req, ctx: Ctx) => {
  const user = await requireUser(req);
  const params = await ctx.params;
  const orgId = parseId(params.orgId);
  await requireOrgMember(user, orgId);
  const { status } = await parseBody(req, org.orgSupportContactStatusBody);
  return ok(
    org.orgSupportContactData,
    await setOrgContactStatus(orgId, parseId(params.id), status),
  );
});
