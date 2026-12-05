import { requireUser } from "@/lib/auth";
import { account } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";
import { markNotificationsRead } from "@/lib/notifications/service";

export const POST = handle(async (req) => {
  const user = await requireUser(req);
  const { ids } = await parseBody(req, account.notificationsReadBody);
  await markNotificationsRead(user.id, ids);
  return ok(account.notificationsReadData, { ok: true });
});
