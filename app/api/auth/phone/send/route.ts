import { normalizePhone, phoneVerifier } from "@/lib/auth";
import { account } from "@/lib/contracts";
import { badRequest, handle, ok, parseBody } from "@/lib/http";

export const POST = handle(async (req) => {
  const { phone } = await parseBody(req, account.phoneSendBody);
  const e164 = normalizePhone(phone);
  if (!e164) throw badRequest("Phone number is not valid", "invalid_phone");
  await phoneVerifier.send(e164);
  return ok(account.phoneSendData, { ok: true });
});
