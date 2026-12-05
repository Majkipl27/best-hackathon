import { normalizePhone, signInWithPhone } from "@/lib/auth";
import { toProfile } from "@/lib/account/service";
import { account } from "@/lib/contracts";
import { badRequest, handle, ok, parseBody } from "@/lib/http";

export const POST = handle(async (req) => {
  const { phone, code } = await parseBody(req, account.phoneVerifyBody);
  const e164 = normalizePhone(phone);
  if (!e164) throw badRequest("Phone number is not valid", "invalid_phone");
  const profile = await signInWithPhone(e164, code);
  return ok(account.phoneVerifyData, { profile: toProfile(profile) });
});
