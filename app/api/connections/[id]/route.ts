import { connection } from "next/server";

import { requireUser } from "@/lib/auth";
import { matching } from "@/lib/contracts";
import { handle, ok, parseId } from "@/lib/http";
import { getConnection } from "@/lib/matching/service";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (req, ctx: Ctx) => {
  await connection();
  const user = await requireUser(req);
  const id = parseId((await ctx.params).id);
  return ok(matching.connectionData, await getConnection(user.id, id));
});
