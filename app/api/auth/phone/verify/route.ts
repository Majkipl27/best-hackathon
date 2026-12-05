import { cookies } from "next/headers";

import { normalizePhone, signInWithPhone } from "@/lib/auth";
import { toProfile, updateProfile } from "@/lib/account/service";
import { account } from "@/lib/contracts";
import { badRequest, handle, ok, parseBody } from "@/lib/http";
import { parsePreferences, PREFS_COOKIE } from "@/lib/preferences";

export const POST = handle(async (req) => {
  const { phone, code } = await parseBody(req, account.phoneVerifyBody);
  const e164 = normalizePhone(phone);
  if (!e164) throw badRequest("Phone number is not valid", "invalid_phone");
  const row = await signInWithPhone(e164, code);
  let profile = toProfile(row);
  // During onboarding the device's display choices win („Aa / Większe litery” and the theme are
  // picked before sign-up, §12.4): copy them to the new profile instead of resetting to defaults.
  if (!row.onboardingDone) {
    const prefs = parsePreferences((await cookies()).get(PREFS_COOKIE)?.value);
    if (prefs) profile = await updateProfile(row.id, prefs);
  }
  return ok(account.phoneVerifyData, { profile });
});
