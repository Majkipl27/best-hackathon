import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { account } from "@/lib/contracts";
import { handle, ok, parseQuery } from "@/lib/http";
import { listNotifications } from "@/lib/notifications/service";

export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  const { after } = parseQuery(req, account.notificationsQuery);
  return ok(account.notificationsData, await listNotifications(user.id, after));
});
