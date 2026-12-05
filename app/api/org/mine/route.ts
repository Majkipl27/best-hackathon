import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { org } from "@/lib/contracts";
import { orgMemberships } from "@/lib/events/service";
import { handle, ok } from "@/lib/http";

/** Organizations the signed-in user belongs to (empty for most people). */
export const GET = handle(async (req) => {
  await connection();
  const user = await requireUser(req);
  return ok(org.orgMineData, await orgMemberships(user.id));
});
