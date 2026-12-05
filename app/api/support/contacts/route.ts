import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";

/** „Tak” on the fixed support screen → call-back request to a competent foundation. STUB. */
export const POST = handle(async (req) => {
  await requireUser(req);
  const body = await parseBody(req, events.supportContactBody);
  const expectedBy = new Date(Date.now() + 24 * 3600_000).toISOString();
  const data =
    body.topic === "oszustwo"
      ? { noOrg: true as const }
      : { expectedBy, orgName: "Fundacja Sąsiedzka" };
  return ok(events.supportContactData, data, { status: 201 });
});
