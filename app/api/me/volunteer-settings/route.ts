import { connection } from "next/server";

import { getVolunteerSettings, saveVolunteerSettings } from "@/lib/account/service";
import { requireUser } from "@/lib/auth";
import { account } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";

export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  return ok(account.volunteerSettingsData, await getVolunteerSettings(user.id));
});

export const PUT = handle(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, account.volunteerSettingsBody);
  return ok(account.volunteerSettingsData, await saveVolunteerSettings(user.id, body));
});
