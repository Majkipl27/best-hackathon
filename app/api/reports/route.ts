import { requireUser } from "@/lib/auth";
import { account } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";
import { report } from "@/lib/safety/service";

export const POST = handle(async (req) => {
  const user = await requireUser(req);
  await report(user.id, await parseBody(req, account.reportBody));
  return ok(account.reportData, { ok: true });
});
