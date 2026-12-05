import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";
import { requestSupportContact } from "@/lib/support/service";

/** „Tak” on the fixed support screen → call-back request to a competent foundation only. */
export const POST = handle(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, events.supportContactBody);
  const data = await requestSupportContact({ id: user.id, city: user.city }, body.topic);
  return ok(events.supportContactData, data, { status: "noOrg" in data ? 200 : 201 });
});
