import { connection } from "next/server";

import { getProfile, updateProfile } from "@/lib/account/service";
import { requireUser } from "@/lib/auth";
import { account } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";

export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  return ok(account.meData, await getProfile(user.id));
});

export const PATCH = handle(async (req) => {
  const user = await requireUser(req);
  const patch = await parseBody(req, account.mePatchBody);
  return ok(account.meData, await updateProfile(user.id, patch));
});
