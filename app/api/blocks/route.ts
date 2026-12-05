import { requireUser } from "@/lib/auth";
import { account } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";
import { block } from "@/lib/safety/service";

export const POST = handle(async (req) => {
  const user = await requireUser(req);
  await block(user.id, await parseBody(req, account.blockBody));
  return ok(account.blockData, { ok: true });
});
