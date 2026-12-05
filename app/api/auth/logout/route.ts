import { endSession } from "@/lib/auth";
import { account } from "@/lib/contracts";
import { handle, ok } from "@/lib/http";

export const POST = handle(async () => {
  await endSession();
  return ok(account.logoutData, { ok: true });
});
